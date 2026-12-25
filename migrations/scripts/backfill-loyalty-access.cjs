'use strict';

/**
 * Move customer directory permissions onto Loyalty and grant WhatsApp
 * conversation access to roles that already configure Integrations.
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

const CUSTOMER_MODULES = [
  'loyalty',
  'loyalty.customers',
  'loyalty.customers.create',
  'loyalty.customers.update',
];
const WHATSAPP_MODULES = [
  'loyalty',
  'loyalty.whatsapp',
];
const OLD_CUSTOMER_MODULES = [
  'admin.customers',
  'admin.customers.create',
  'admin.customers.update',
];

const rows = (result) => {
  const first = Array.isArray(result) ? result[0] : undefined;
  return Array.isArray(first) ? first : [];
};

const toId = (value) => {
  if (value == null) return null;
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

const hasAny = (roles, ids) => ids.some((id) => roles.includes(id));

function nextRoles(roles) {
  const next = [...roles];
  const add = (mods) => {
    for (const module of mods) {
      if (!next.includes(module)) next.push(module);
    }
  };

  if (hasAny(next, ['admin', 'admin.*', 'super_admin', ...OLD_CUSTOMER_MODULES, 'loyalty.customers'])) {
    add(CUSTOMER_MODULES);
  }
  if (hasAny(next, ['integrations', 'integrations.configuration', 'loyalty.whatsapp'])) {
    add(WHATSAPP_MODULES);
  }

  return next.filter((role) => !OLD_CUSTOMER_MODULES.includes(role));
}

async function backfillTable(db, table, stats) {
  const records = rows(await db.query(`SELECT id, roles FROM ${table}`));
  for (const row of records) {
    const roles = Array.isArray(row.roles) ? row.roles.map(String) : [];
    if (!roles.length) {
      stats.skipped += 1;
      continue;
    }
    const next = nextRoles(roles);
    const changed = next.length !== roles.length || next.some((role, index) => role !== roles[index]);
    if (!changed) {
      stats.unchanged += 1;
      continue;
    }
    stats.updated += 1;
    if (!DRY_RUN) {
      await db.query(`UPDATE $id SET roles = $roles`, {
        id: new StringRecordId(toId(row.id)),
        roles: next,
      });
    }
  }
}

async function main() {
  const db = new Surreal();
  await db.connect(DB_URL);
  await db.signin({ username: DB_USER, password: DB_PASS });
  await db.use({ namespace: DB_NS, database: DB_NAME });
  const stats = { updated: 0, unchanged: 0, skipped: 0 };
  await backfillTable(db, 'user_role', stats);
  await backfillTable(db, 'user', stats);
  console.log(stats);
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
