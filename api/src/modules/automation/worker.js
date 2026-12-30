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
} = require('./helpers');
const { deliverRule, isLargeDiscount } = require('./delivery');
const { evaluateLiveRule, liveRunKey } = require('./live-ops');
const {
  EVENT_SOURCES,
  loadNewSourceRows,
  expandSourceEvents,
  rowStamp,
} = require('./events');

const TICK_MS = 30_000;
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
    slot: slot || null,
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
  for (const source of EVENT_SOURCES) {
    const existing = await loadCursor(source.key);
    if (!existing) {
      await saveCursor(source.key, now, null);
      logger.info('automation', `seeded ${source.key} cursor to ${now}`);
    }
  }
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

function ruleMatchesEvent(rule, eventName, event) {
  if (String(rule.trigger_type || '') !== 'event') return false;
  if (String(rule.event_name || '') !== eventName) return false;
  if (eventName === 'order_discount' && rule.event_large_discount_only && !isLargeDiscount(event.record || event)) {
    return false;
  }
  return true;
}

async function deliverMatchedRules(eventRules, event) {
  const eventId = recordId(event.id);
  for (const rule of eventRules) {
    if (!ruleMatchesEvent(rule, event.eventName, event)) continue;
    try {
      if (await eventAlreadyRan(rule, eventId)) continue;
      const claimed = await markEventRan(rule, event.eventName, eventId);
      if (!claimed) continue;
      await deliverRule(rule, { event });
      await new Promise((resolve) => setImmediate(resolve));
      logger.info('automation', `event ${event.eventName} ${eventId} delivered ${rule.name}`);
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
          { rule: rule.id, error: `${event.eventName} ${eventId}: ${message}`, created_at: nowDate() },
        );
      } catch {
        // Logging must not stop POS.
      }
    }
  }
}

async function runDueEvents(rules) {
  await seedCursorsIfNeeded();
  const eventRules = rules.filter((rule) => String(rule.trigger_type || '') === 'event');

  for (const source of EVENT_SOURCES) {
    const cursor = await loadCursor(source.key);
    if (!cursor) continue;
    let rows = [];
    try {
      rows = await loadNewSourceRows(source, cursor, BATCH_LIMIT);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.warn('automation', `event source ${source.key} skipped`, message);
      continue;
    }
    if (!rows.length) continue;

    let last = cursor;
    for (const row of rows) {
      const expanded = await expandSourceEvents(source, row);
      for (const event of expanded) {
        await deliverMatchedRules(eventRules, event);
      }
      last = {
        last_created_at: rowStamp(row, source) || row.created_at,
        last_id: recordId(row.id),
      };
    }

    await saveCursor(source.key, last.last_created_at, last.last_id);
  }
}

async function runLiveRules(rules) {
  const liveRules = rules.filter((rule) => String(rule.trigger_type || '') === 'live');
  for (const rule of liveRules) {
    try {
      const finding = await evaluateLiveRule(rule);
      if (!finding) {
        if (rule.last_run_key) await stampLastRun(rule, null);
        continue;
      }
      const key = liveRunKey(rule, finding);
      if (String(rule.last_run_key || '') === key) continue;
      await deliverRule(rule, { live: finding });
      await new Promise((resolve) => setImmediate(resolve));
      await stampLastRun(rule, key);
      logger.info('automation', `live delivered ${rule.name} (${rule.live_kind})`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('automation', `live failed ${rule.name}`, message);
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

async function tick() {
  if (ticking) return;
  ticking = true;
  try {
    const rules = await loadEnabledRules();
    await runDueSchedules(rules);
    await runDueEvents(rules);
    await runLiveRules(rules);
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
  runLiveRules,
};
