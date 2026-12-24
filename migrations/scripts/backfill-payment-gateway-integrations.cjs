'use strict';

/**
 * Copy existing Remote payment_type gateway setup into Integrations.
 * Encrypted credential blobs are copied as stored.
 */

const path = require('path');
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
const DRY_RUN = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';

const GATEWAY_IDS = ['stripe', 'paypal', 'razorpay', 'jazzcash', 'mpesa', 'telebirr', 'nano'];

const cryptoMod = require(path.resolve(
  __dirname,
  '..',
  '..',
  'payments',
  'src',
  'lib',
  'payment-credential.crypto.js',
));

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function settingKey(gatewayId) {
  return `payment_gateway_${gatewayId}`;
}

function providerId(gatewayId) {
  return `provider:${gatewayId}`;
}

async function loadSetting(db, key) {
  return rowsOf(await db.query(
    `SELECT * FROM setting WHERE key = $key AND is_global = true LIMIT 1`,
    { key },
  ))[0] || null;
}

async function saveSetting(db, key, values) {
  const existing = await loadSetting(db, key);
  if (existing?.id) {
    await db.query(`UPDATE $id MERGE { values: $values }`, { id: existing.id, values });
    return;
  }
  await db.query(
    `CREATE setting CONTENT { key: $key, values: $values, is_global: true }`,
    { key, values },
  );
}

async function upsertProvider(db, gatewayId, enabled) {
  const id = providerId(gatewayId);
  const existing = rowsOf(await db.query(
    `SELECT id, enabled FROM integration_installed_provider WHERE provider_id = $providerId`,
    { providerId: id },
  ));
  if (existing.length > 0) {
    for (const row of existing) {
      if (enabled && row.enabled !== true) {
        await db.query(`UPDATE $id MERGE { enabled: true, updated_at: time::now() }`, { id: row.id });
      }
    }
    return;
  }
  await db.query(
    `CREATE integration_installed_provider CONTENT {
       provider_id: $providerId,
       enabled: $enabled,
       updated_at: time::now()
     }`,
    { providerId: id, enabled },
  );
}

function encryptLegacyConfig(raw) {
  if (raw == null) return null;
  if (typeof raw === 'string' && (raw.startsWith('enc:v1:') || raw.startsWith('PLAINTEXT:'))) {
    return raw;
  }
  let config = raw;
  if (typeof raw === 'string') {
    try {
      config = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!config || typeof config !== 'object') return null;
  const ciphertext = cryptoMod.encryptGatewayConfig(config);
  if (typeof ciphertext === 'string' && ciphertext.startsWith('PLAINTEXT:')) {
    throw new Error('PAYMENT_CREDENTIAL_ENCRYPTION_KEY is required to encrypt legacy gateway_config');
  }
  return ciphertext;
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

  const paymentTypes = rowsOf(await db.query(
    `SELECT id, name, type, gateway, gateway_mode, gateway_config, gateway_config_encrypted, deleted_at
     FROM payment_type
     WHERE string::lowercase(type) = 'remote'
       AND gateway != NONE AND gateway != NULL
       AND (deleted_at = NONE OR deleted_at = NULL)`,
  ));

  const copied = new Set();
  for (const row of paymentTypes) {
    const gatewayId = String(row.gateway || '').trim().toLowerCase();
    if (!GATEWAY_IDS.includes(gatewayId)) {
      console.warn(`SKIP unknown gateway ${row.id} gateway=${row.gateway}`);
      continue;
    }

    const key = settingKey(gatewayId);
    const existing = await loadSetting(db, key);
    if (existing?.values) {
      if (copied.has(gatewayId)) {
        console.warn(`WARN ${gatewayId} already copied; ignoring extra payment type ${row.id}`);
      } else {
        console.log(`KEEP ${key} already present`);
        copied.add(gatewayId);
      }
      if (!DRY_RUN) await upsertProvider(db, gatewayId, true);
      continue;
    }

    if (copied.has(gatewayId)) {
      console.warn(`WARN ${gatewayId} already copied from another payment type; ignoring ${row.id}`);
      continue;
    }

    let encrypted = row.gateway_config_encrypted || null;
    if (!encrypted && row.gateway_config) {
      encrypted = encryptLegacyConfig(row.gateway_config);
    }
    if (!encrypted) {
      console.warn(`SKIP ${row.id} has gateway ${gatewayId} but no credentials`);
      continue;
    }

    const values = {
      mode: row.gateway_mode === 'live' ? 'live' : 'sandbox',
      gateway_config_encrypted: encrypted,
      credentials_updated_at: new Date().toISOString(),
    };
    console.log(`${DRY_RUN ? 'DRY-RUN' : 'COPY'} ${row.id} -> ${key} mode=${values.mode}`);
    if (!DRY_RUN) {
      await saveSetting(db, key, values);
      await upsertProvider(db, gatewayId, true);
    }
    copied.add(gatewayId);
  }

  const status = {};
  for (const gatewayId of GATEWAY_IDS) {
    const setting = await loadSetting(db, settingKey(gatewayId));
    const installed = rowsOf(await db.query(
      `SELECT enabled FROM integration_installed_provider WHERE provider_id = $providerId`,
      { providerId: providerId(gatewayId) },
    ));
    const configured = Boolean(setting?.values?.gateway_config_encrypted);
    status[gatewayId] = {
      enabled: installed.some((row) => row.enabled === true),
      configured,
      mode: setting?.values?.mode === 'live' ? 'live' : 'sandbox',
    };
  }

  console.log(`${DRY_RUN ? 'DRY-RUN' : 'STATUS'} payment_gateway_status`, status);
  if (!DRY_RUN) {
    await saveSetting(db, 'payment_gateway_status', status);
  }

  await db.close();
}

main().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
