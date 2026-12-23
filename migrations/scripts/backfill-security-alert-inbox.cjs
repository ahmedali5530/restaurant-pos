'use strict';

/**
 * Copy currently open security_alerts into user_notification for users whose
 * role includes admin.security_alerts. Safe to re-run: skips existing pairs.
 */

const WS = require('ws');
const { Surreal } = require('surrealdb');

if (typeof global.WebSocket === 'undefined') {
  global.WebSocket = WS;
}

const DB_URL = process.env.SURREAL_URL || 'ws://localhost:8000/rpc';
const DB_NS = process.env.SURREAL_NS || 'posr';
const DB_NAME = process.env.SURREAL_DB || 'posr';
const DB_USER = process.env.SURREAL_USER;
const DB_PASS = process.env.SURREAL_PASS;
const MODULE = 'admin.security_alerts';

const rowsOf = (result) => {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
};

const alertKey = (id) => {
  const raw = String(id ?? '');
  const colon = raw.lastIndexOf(':');
  return colon >= 0 ? raw.slice(colon + 1) : raw;
};

async function main() {
  if (!DB_USER || !DB_PASS) {
    throw new Error('SURREAL_USER and SURREAL_PASS are required');
  }
  const db = new Surreal();
  await db.connect(DB_URL);
  await db.signin({ username: DB_USER, password: DB_PASS });
  await db.use({ namespace: DB_NS, database: DB_NAME });

  const alerts = rowsOf(await db.query(
    `SELECT id, rule_name, severity, actor_login, source_ip, count FROM security_alerts WHERE status = 'open'`,
  ));
  const users = rowsOf(await db.query(
    `SELECT id, user_role.roles AS modules FROM user WHERE deleted_at = none FETCH user_role`,
  ));
  const recipients = users.filter((user) => Array.isArray(user.modules) && (
    user.modules.includes(MODULE) || user.modules.includes('admin')
  ));

  let created = 0;
  for (const alert of alerts) {
    const key = alertKey(alert.id);
    const title = String(alert.rule_name || 'Security alert');
    const body = [
      alert.actor_login ? `Actor: ${alert.actor_login}` : null,
      alert.source_ip ? `IP: ${alert.source_ip}` : null,
      alert.count != null ? `Count: ${alert.count}` : null,
    ].filter(Boolean).join(' · ') || title;

    for (const user of recipients) {
      const existing = rowsOf(await db.query(
        `SELECT id FROM user_notification WHERE recipient = $recipient AND security_alert = $alert LIMIT 1`,
        { recipient: user.id, alert: key },
      ));
      if (existing.length) continue;
      await db.query(
        `CREATE user_notification CONTENT {
          recipient: $recipient,
          title: $title,
          body: $body,
          severity: $severity,
          source: 'security',
          security_alert: $alert,
          payload: $payload,
          created_at: time::now()
        }`,
        {
          recipient: user.id,
          title,
          body,
          severity: alert.severity || 'warning',
          alert: key,
          payload: {
            actor_login: alert.actor_login || null,
            source_ip: alert.source_ip || null,
            count: alert.count ?? null,
          },
        },
      );
      created += 1;
    }
  }

  console.log(`Backfilled ${created} security inbox rows`);
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
