'use strict';

/**
 * Grant Reservations and customer import to roles that already manage
 * Loyalty customers or the restaurant floor.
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

const CUSTOMER_IMPORT = ['loyalty.customers.import'];
const RESERVATION_MODULES = [
  'loyalty',
  'loyalty.reservations',
  'loyalty.reservations.create',
  'loyalty.reservations.update',
];
const LEGACY_RESERVATION_MODULES = {
  reservations: 'loyalty.reservations',
  'reservations.list': 'loyalty.reservations',
  'reservations.list.create': 'loyalty.reservations.create',
  'reservations.list.update': 'loyalty.reservations.update',
};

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

function nextRoles(roles) {
  const next = [];
  for (const role of roles) {
    const mapped = LEGACY_RESERVATION_MODULES[role] || role;
    if (!next.includes(mapped)) next.push(mapped);
  }
  const hasCustomer = next.some((role) =>
    role === 'loyalty' ||
    role === 'loyalty.customers' ||
    role === 'admin' ||
    role === 'admin.*' ||
    role === 'super_admin' ||
    String(role).startsWith('loyalty.customers'),
  );
  if (hasCustomer) {
    for (const module of CUSTOMER_IMPORT) {
      if (!next.includes(module)) next.push(module);
    }
  }

  const hasFloor = next.some((role) =>
    role === 'admin' ||
    role === 'admin.*' ||
    role === 'super_admin' ||
    role === 'loyalty' ||
    role === 'menu' ||
    String(role).startsWith('admin.tables') ||
    String(role).startsWith('loyalty.reservations') ||
    String(role).startsWith('reservations'),
  );
  if (hasFloor) {
    for (const module of RESERVATION_MODULES) {
      if (!next.includes(module)) next.push(module);
    }
  }
  return next;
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
    if (next.length === roles.length && next.every((role, index) => role === roles[index])) {
      stats.skipped += 1;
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
  const stats = { updated: 0, skipped: 0 };
  await backfillTable(db, 'user_role', stats);
  await backfillTable(db, 'user', stats);
  console.log(`reservations access backfill: updated=${stats.updated} skipped=${stats.skipped}${DRY_RUN ? ' (dry run)' : ''}`);
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
