'use strict';

const { getClient } = require('../../lib/surreal-client');
const logger = require('../../lib/logger');
const {
  rowsOf,
  recordId,
  asArray,
  nowDate,
  asDate,
  zonedParts,
  scheduleSlotKey,
  compareCursor,
} = require('./helpers');
const { deliverRule, isLargeDiscount } = require('./delivery');

const TICK_MS = 30_000;
const EVENT_TABLES = ['order_void', 'order_refund', 'order_discount'];
const BATCH_LIMIT = 100;

let timer = null;
let ticking = false;

async function loadEnabledRules() {
  const db = await getClient();
  return rowsOf(await db.query(
    `SELECT * FROM automation_rule WHERE enabled = true AND deleted_at = none`,
  )).filter((rule) => rule?.id);
}

function scheduleMatches(rule, now = new Date()) {
  const trigger = String(rule.trigger_type || 'schedule');
  if (trigger !== 'schedule') return false;
  const time = String(rule.schedule_time || '').trim();
  if (!/^\d{2}:\d{2}$/.test(time)) return false;
  const parts = zonedParts(now);
  const hhmm = `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
  if (hhmm !== time) return false;
  const days = asArray(rule.schedule_days);
  if (days.length && !days.includes(parts.weekday)) return false;
  const slot = scheduleSlotKey(now);
  return String(rule.last_run_key || '') !== slot;
}

async function stampLastRun(rule, slot) {
  const db = await getClient();
  await db.query(`UPDATE $id SET last_run_key = $slot, updated_at = $updated_at`, {
    id: rule.id,
    slot,
    updated_at: nowDate(),
  });
}

async function runDueSchedules(rules) {
  const now = new Date();
  const slot = scheduleSlotKey(now);
  for (const rule of rules) {
    if (!scheduleMatches(rule, now)) continue;
    try {
      await deliverRule(rule);
      await new Promise((resolve) => setImmediate(resolve));
      await stampLastRun(rule, slot);
      logger.info('automation', `schedule delivered ${rule.name} at ${slot}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('automation', `schedule failed ${rule.name}`, message);
      try {
        const db = await getClient();
        await db.query(
          `CREATE notification_delivery CONTENT {
            rule: $rule,
            recipient: none,
            channel: 'worker',
            status: 'failed',
            error: $error,
            created_at: $created_at
          }`,
          { rule: rule.id, error: message, created_at: nowDate() },
        );
      } catch {
        // Logging must not stop POS.
      }
    }
  }
}

async function loadCursor(tableName) {
  const db = await getClient();
  const rows = rowsOf(await db.query(
    `SELECT * FROM automation_worker_cursor WHERE table_name = $table_name LIMIT 1`,
    { table_name: tableName },
  ));
  return rows[0] || null;
}

async function saveCursor(tableName, lastCreatedAt, lastId) {
  const db = await getClient();
  const existing = await loadCursor(tableName);
  if (existing?.id) {
    await db.query(
      `UPDATE $id SET last_created_at = $last_created_at, last_id = $last_id`,
      { id: existing.id, last_created_at: asDate(lastCreatedAt), last_id: lastId || null },
    );
    return;
  }
  await db.query(
    `CREATE automation_worker_cursor CONTENT {
      table_name: $table_name,
      last_created_at: $last_created_at,
      last_id: $last_id
    }`,
    { table_name: tableName, last_created_at: asDate(lastCreatedAt), last_id: lastId || null },
  );
}

async function seedCursorsIfNeeded() {
  const now = nowDate();
  for (const tableName of EVENT_TABLES) {
    const existing = await loadCursor(tableName);
    if (!existing) {
      await saveCursor(tableName, now, null);
      logger.info('automation', `seeded ${tableName} cursor to ${now}`);
    }
  }
}

async function loadNewEvents(tableName, cursor) {
  const db = await getClient();
  const rows = rowsOf(await db.query(
    `SELECT * FROM ${tableName}
     WHERE created_at >= $since
     ORDER BY created_at ASC
     LIMIT ${BATCH_LIMIT}`,
    { since: cursor.last_created_at },
  ));
  return rows
    .filter((row) => compareCursor(row, cursor) > 0)
    .slice(0, BATCH_LIMIT);
}

async function eventAlreadyRan(rule, eventId) {
  const db = await getClient();
  const rows = rowsOf(await db.query(
    `SELECT id FROM automation_event_run WHERE rule = $rule AND event_id = $event_id LIMIT 1`,
    { rule: rule.id, event_id: eventId },
  ));
  return Boolean(rows[0]);
}

async function markEventRan(rule, tableName, eventId) {
  const db = await getClient();
  try {
    await db.query(
      `CREATE automation_event_run CONTENT {
        rule: $rule,
        event_table: $event_table,
        event_id: $event_id,
        created_at: $created_at
      }`,
      {
        rule: rule.id,
        event_table: tableName,
        event_id: eventId,
        created_at: nowDate(),
      },
    );
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/already exists|unique|index/i.test(message)) return false;
    throw error;
  }
}

function ruleMatchesEvent(rule, tableName, event) {
  if (String(rule.trigger_type || '') !== 'event') return false;
  if (String(rule.event_name || '') !== tableName) return false;
  if (tableName === 'order_discount' && rule.event_large_discount_only && !isLargeDiscount(event)) {
    return false;
  }
  return true;
}

async function runDueEvents(rules) {
  await seedCursorsIfNeeded();
  const eventRules = rules.filter((rule) => String(rule.trigger_type || '') === 'event');

  for (const tableName of EVENT_TABLES) {
    const cursor = await loadCursor(tableName);
    if (!cursor) continue;
    const events = await loadNewEvents(tableName, cursor);
    if (!events.length) continue;

    let last = cursor;
    for (const event of events) {
      const eventId = recordId(event.id);
      const payload = { ...event, id: event.id, table: tableName };
      for (const rule of eventRules) {
        if (!ruleMatchesEvent(rule, tableName, event)) continue;
        try {
          if (await eventAlreadyRan(rule, eventId)) continue;
          const claimed = await markEventRan(rule, tableName, eventId);
          if (!claimed) continue;
          await deliverRule(rule, { event: payload });
          await new Promise((resolve) => setImmediate(resolve));
          logger.info('automation', `event ${eventId} delivered ${rule.name}`);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          logger.error('automation', `event ${eventId} failed ${rule.name}`, message);
          try {
            const db = await getClient();
            await db.query(
              `CREATE notification_delivery CONTENT {
                rule: $rule,
                recipient: none,
                channel: 'worker',
                status: 'failed',
                error: $error,
                created_at: $created_at
              }`,
              { rule: rule.id, error: `${eventId}: ${message}`, created_at: nowDate() },
            );
          } catch {
            // Logging must not stop POS.
          }
        }
      }
      last = {
        last_created_at: event.created_at,
        last_id: eventId,
      };
    }

    await saveCursor(tableName, last.last_created_at, last.last_id);
  }
}

async function tick() {
  if (ticking) return;
  ticking = true;
  try {
    const rules = await loadEnabledRules();
    await runDueSchedules(rules);
    await runDueEvents(rules);
  } catch (error) {
    logger.error('automation', 'worker tick failed', error instanceof Error ? error.message : String(error));
  } finally {
    ticking = false;
  }
}

function startAutomationWorker() {
  if (timer) return;
  logger.info('automation', `worker started (every ${TICK_MS / 1000}s)`);
  void tick();
  timer = setInterval(() => {
    void tick();
  }, TICK_MS);
  if (typeof timer.unref === 'function') timer.unref();
}

module.exports = {
  startAutomationWorker,
  tick,
  scheduleMatches,
};
