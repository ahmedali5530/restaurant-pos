'use strict';

/**
 * Copy legacy SMTP/Twilio notification settings into Email/SMS/WhatsApp channel records.
 * Encrypted secret fields are copied as stored.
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

async function loadSetting(db, key) {
  return rowsOf(await db.query(
    `SELECT * FROM setting WHERE key = $key AND is_global = true LIMIT 1`,
    { key },
  ))[0] || null;
}

async function saveIfMissing(db, key, values) {
  const existing = await loadSetting(db, key);
  if (existing?.values) return false;
  await db.query(
    `CREATE setting CONTENT { key: $key, values: $values, is_global: true }`,
    { key, values },
  );
  return true;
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

  const smtp = await loadSetting(db, 'notification_smtp');
  if (smtp?.values) {
    await saveIfMissing(db, 'notification_email', {
      provider: 'smtp',
      host: smtp.values.host || '',
      port: Number(smtp.values.port) || 587,
      secure: Boolean(smtp.values.secure),
      username: smtp.values.username || '',
      from: smtp.values.from || '',
      password: smtp.values.password || '',
    });
  }

  const twilio = await loadSetting(db, 'notification_twilio');
  if (twilio?.values) {
    if (String(twilio.values.smsFrom || '').trim()) {
      await saveIfMissing(db, 'notification_sms', {
        provider: 'twilio',
        accountSid: twilio.values.accountSid || '',
        from: twilio.values.smsFrom || '',
        authToken: twilio.values.authToken || '',
      });
    }
    if (String(twilio.values.whatsappFrom || '').trim()) {
      await saveIfMissing(db, 'notification_whatsapp', {
        provider: 'twilio',
        accountSid: twilio.values.accountSid || '',
        from: twilio.values.whatsappFrom || '',
        authToken: twilio.values.authToken || '',
      });
    }
  }

  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
