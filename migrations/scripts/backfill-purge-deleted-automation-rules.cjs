'use strict';

/**
 * Permanently remove automation rules that were previously soft-deleted.
 * Inbox and delivery rows keep their title/body; the rule link is cleared.
 */

const WS = require('ws');
const { Surreal, StringRecordId } = require('surrealdb');
if (typeof global.WebSocket === 'undefined') {
  global.WebSocket = WS;
}

const DB_URL = process.env.SURREAL_URL || 'ws://localhost:8000/rpc';
const DB_NS = process.env.SURREAL_NS || 'posr';
const DB_NAME = process.env.SURREAL_DB || 'posr';
const DB_USER = process.env.SURREAL_USER;
const DB_PASS = process.env.SURREAL_PASS;
if (!DB_USER || !DB_PASS) {
  console.error('ERROR: SURREAL_USER and SURREAL_PASS env vars are required.');
  process.exit(1);
}
const DRY_RUN = process.env.DRY_RUN === '1';

const rows = (result) => {
  const first = Array.isArray(result) ? result[0] : undefined;
  return Array.isArray(first) ? first : [];
};

const toId = (value) => {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && typeof value.toString === 'function') {
    const asString = value.toString();
    if (asString && asString !== '[object Object]' && asString.includes(':')) {
      return asString;
    }
  }
  if (typeof value === 'object' && value.tb != null && value.id != null) {
    return `${value.tb}:${value.id}`;
  }
  return String(value);
};

async function main() {
  const db = new Surreal();
  await db.connect(DB_URL);
  await db.signin({ username: DB_USER, password: DB_PASS });
  await db.use({ namespace: DB_NS, database: DB_NAME });

  const rules = rows(await db.query(
    'SELECT id FROM automation_rule WHERE deleted_at != none',
  ));
  const stats = { purged: 0 };
  for (const rule of rules) {
    const id = new StringRecordId(toId(rule.id));
    stats.purged += 1;
    if (!DRY_RUN) {
      await db.query('UPDATE user_notification SET rule = none WHERE rule = $id', { id });
      await db.query('UPDATE notification_delivery SET rule = none WHERE rule = $id', { id });
      await db.query('DELETE $id', { id });
    }
  }

  console.log(stats);
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
