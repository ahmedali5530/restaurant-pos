'use strict';

/**
 * Convert automation_rule recipient_users / recipient_roles from login PINs
 * or names to user and role record ids.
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

const normalizeToken = (token, table) => {
  const value = String(token ?? '').trim();
  if (!value) return '';
  return value.includes(':') ? value : `${table}:${value}`;
};

const userName = (user) => `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();

const matchUser = (token, user) => {
  const lookup = String(token ?? '').trim();
  if (!lookup) return false;
  const id = toId(user.id);
  if (lookup === id || normalizeToken(lookup, 'user') === id) return true;
  if (String(user.login ?? '').toLowerCase() === lookup.toLowerCase()) return true;
  return userName(user).toLowerCase() === lookup.toLowerCase();
};

const matchRole = (token, role) => {
  const lookup = String(token ?? '').trim();
  if (!lookup) return false;
  const id = toId(role.id);
  if (lookup === id || normalizeToken(lookup, 'user_role') === id) return true;
  return String(role.name ?? '').toLowerCase() === lookup.toLowerCase();
};

const resolveIds = (tokens, records, matcher) => {
  const resolved = [];
  for (const token of Array.isArray(tokens) ? tokens : []) {
    const match = records.find((record) => matcher(token, record));
    const id = match ? toId(match.id) : String(token ?? '').trim();
    if (id && !resolved.includes(id)) resolved.push(id);
  }
  return resolved;
};

const sameList = (left, right) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

async function main() {
  const db = new Surreal();
  await db.connect(DB_URL);
  await db.signin({ username: DB_USER, password: DB_PASS });
  await db.use({ namespace: DB_NS, database: DB_NAME });

  const users = rows(await db.query(
    'SELECT id, login, first_name, last_name FROM user WHERE deleted_at = none',
  ));
  const roles = rows(await db.query(
    'SELECT id, name FROM user_role WHERE deleted_at = none',
  ));
  const rules = rows(await db.query(
    'SELECT id, recipient_users, recipient_roles FROM automation_rule',
  ));

  const stats = { updated: 0, unchanged: 0 };
  for (const rule of rules) {
    const nextUsers = resolveIds(rule.recipient_users, users, matchUser);
    const nextRoles = resolveIds(rule.recipient_roles, roles, matchRole);
    const currentUsers = (Array.isArray(rule.recipient_users) ? rule.recipient_users : []).map(String);
    const currentRoles = (Array.isArray(rule.recipient_roles) ? rule.recipient_roles : []).map(String);
    if (sameList(currentUsers, nextUsers) && sameList(currentRoles, nextRoles)) {
      stats.unchanged += 1;
      continue;
    }
    stats.updated += 1;
    if (!DRY_RUN) {
      await db.query(
        'UPDATE $id SET recipient_users = $recipient_users, recipient_roles = $recipient_roles',
        {
          id: new StringRecordId(toId(rule.id)),
          recipient_users: nextUsers,
          recipient_roles: nextRoles,
        },
      );
    }
  }

  console.log(stats);
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
