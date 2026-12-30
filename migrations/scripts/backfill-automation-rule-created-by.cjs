'use strict';

/**
 * Backfill automation_rule.created_by when missing.
 * Prefers a Master-role user, otherwise the oldest non-deleted user.
 */

const WS = require('ws');
const { Surreal } = require('surrealdb');

if (typeof global.WebSocket === 'undefined') {
  global.WebSocket = WS;
}

const DB_URL = process.env.SURREAL_URL || 'ws://127.0.0.1:8001/rpc';
const DB_NS = process.env.SURREAL_NS || 'posr';
const DB_NAME = process.env.SURREAL_DB || 'posr';
const DB_USER = process.env.SURREAL_USER;
const DB_PASS = process.env.SURREAL_PASS;

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

async function main() {
  if (!DB_USER || !DB_PASS) {
    console.error('SURREAL_USER and SURREAL_PASS are required');
    process.exit(1);
  }
  const db = new Surreal();
  await db.connect(DB_URL);
  await db.signin({ username: DB_USER, password: DB_PASS });
  await db.use({ namespace: DB_NS, database: DB_NAME });

  const rules = rowsOf(await db.query(
    `SELECT id FROM automation_rule WHERE created_by = none AND deleted_at = none`,
  ));
  if (!rules.length) {
    console.log('No automation rules need created_by backfill');
    await db.close();
    return;
  }

  const masters = rowsOf(await db.query(
    `SELECT id, user_role.name AS role_name FROM user WHERE deleted_at = none FETCH user_role`,
  ));
  const master = masters.find((row) => String(row.role_name || '').toLowerCase() === 'master')
    || masters[0];
  if (!master?.id) {
    console.error('No user found to stamp as created_by');
    process.exit(1);
  }

  for (const rule of rules) {
    await db.query(`UPDATE $id SET created_by = $created_by`, {
      id: rule.id,
      created_by: master.id,
    });
  }
  console.log(`Backfilled created_by on ${rules.length} automation rule(s)`);
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
