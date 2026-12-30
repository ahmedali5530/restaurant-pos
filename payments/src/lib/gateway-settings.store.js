'use strict';

const { getClient } = require('./surreal-client');
const { getGatewayDriver } = require('../gateways/registry');
const { normalizeNodeUrl } = require('../gateways/nano/nano.rpc');
const logger = require('./logger');
const {
  encryptGatewayConfig,
  decryptGatewayConfig,
  isEncrypted,
} = require('./payment-credential.crypto');
const {
  GATEWAY_IDS,
  GATEWAY_LABELS,
  PAYMENT_GATEWAY_STATUS_KEY,
  normalizeGatewayId,
  isKnownGatewayId,
  paymentGatewaySettingKey,
  paymentProviderId,
} = require('./gateway-ids');
const { mergeGatewayConfig, publicConfigFor } = require('./gateway-settings.pure');

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return first ? [first] : [];
}

function firstRow(result) {
  return rowsOf(result)[0] || null;
}

async function loadSetting(key) {
  const db = await getClient();
  return firstRow(await db.query(
    `SELECT * FROM setting WHERE key = $key AND is_global = true LIMIT 1`,
    { key },
  ));
}

async function saveSetting(key, values) {
  const existing = await loadSetting(key);
  const db = await getClient();
  if (existing?.id) {
    await db.query(`UPDATE $id MERGE { values: $values }`, { id: existing.id, values });
    return;
  }
  await db.query(
    `CREATE setting CONTENT { key: $key, values: $values, is_global: true }`,
    { key, values },
  );
}

function cleanConfig(input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const next = {};
  for (const key of GATEWAY_CONFIG_KEYS) {
    if (source[key] == null) continue;
    const text = String(source[key]).trim();
    if (text) next[key] = text;
  }
  return next;
}

function decryptStoredConfig(stored) {
  if (stored == null || stored === '') return null;
  if (typeof stored === 'object' && !Array.isArray(stored)) return stored;
  if (typeof stored !== 'string') return null;
  return decryptGatewayConfig(stored);
}

function isGatewayConfigured(gatewayId, config, mode) {
  if (!config || typeof config !== 'object') return false;
  try {
    const driver = getGatewayDriver(gatewayId);
    if (!driver.requiresServerConfig) return true;
    return Boolean(driver.mapCredentials(config, mode === 'live' ? 'live' : 'sandbox'));
  } catch {
    return false;
  }
}

async function loadGatewayRecord(gatewayId) {
  const id = normalizeGatewayId(gatewayId);
  if (!isKnownGatewayId(id)) {
    throw new Error(`Unsupported payment gateway: ${gatewayId}`);
  }
  const row = await loadSetting(paymentGatewaySettingKey(id));
  return row?.values && typeof row.values === 'object' ? row.values : null;
}

async function loadEnabledMap() {
  const db = await getClient();
  const rows = rowsOf(await db.query(
    `SELECT provider_id, enabled FROM integration_installed_provider WHERE string::starts_with(provider_id, 'provider:')`,
  ));
  const enabled = {};
  for (const row of rows) {
    const providerId = String(row?.provider_id || '');
    if (!providerId.startsWith('provider:')) continue;
    const gatewayId = providerId.slice('provider:'.length);
    if (!isKnownGatewayId(gatewayId)) continue;
    enabled[gatewayId] = Boolean(enabled[gatewayId] || row.enabled);
  }
  return enabled;
}

function resolveRecordConfig(record) {
  if (!record) return { mode: 'sandbox', config: null, encrypted: null };
  const mode = record.mode === 'live' ? 'live' : 'sandbox';
  const encrypted = record.gateway_config_encrypted || null;
  let config = null;
  try {
    config = decryptStoredConfig(encrypted);
  } catch (err) {
    logger.warn('gateway-settings', 'Failed to decrypt gateway config', {
      message: err.message,
    });
  }
  return { mode, config, encrypted };
}

async function toPublicGateway(gatewayId, enabledMap) {
  const id = normalizeGatewayId(gatewayId);
  const record = await loadGatewayRecord(id);
  const { mode, config, encrypted } = resolveRecordConfig(record);
  const { publicConfig, hasSecrets } = publicConfigFor(id, config);
  const enabled = enabledMap ? Boolean(enabledMap[id]) : false;
  return {
    id,
    label: GATEWAY_LABELS[id] || id,
    configured: isGatewayConfigured(id, config, mode),
    enabled,
    mode,
    hasCredentials: Boolean(encrypted) || Object.values(hasSecrets).some(Boolean),
    publicConfig,
    hasSecrets,
  };
}

async function listPublicGateways() {
  const enabledMap = await loadEnabledMap();
  const gateways = [];
  for (const id of GATEWAY_IDS) {
    gateways.push(await toPublicGateway(id, enabledMap));
  }
  return gateways;
}

async function refreshPaymentGatewayStatus() {
  const gateways = await listPublicGateways();
  const values = {};
  for (const gateway of gateways) {
    values[gateway.id] = {
      enabled: gateway.enabled,
      configured: gateway.configured,
      mode: gateway.mode,
    };
  }
  await saveSetting(PAYMENT_GATEWAY_STATUS_KEY, values);
  return values;
}

async function denormalizeGatewayMode(gatewayId, mode) {
  const db = await getClient();
  await db.query(
    `UPDATE payment_type SET gateway_mode = $mode
     WHERE gateway = $gateway AND string::lowercase(type) = 'remote'
       AND (deleted_at = NONE OR deleted_at = NULL)`,
    { gateway: gatewayId, mode },
  );
}

function assertNanoUrl(gatewayId, config) {
  if (gatewayId !== 'nano') return;
  const nodeUrl = String(config?.client_id || '').trim();
  if (!nodeUrl) return;
  normalizeNodeUrl(nodeUrl);
}

async function saveGatewaySettings(gatewayId, { mode, gatewayConfig } = {}) {
  const id = normalizeGatewayId(gatewayId);
  if (!isKnownGatewayId(id)) {
    throw new Error(`Unsupported payment gateway: ${gatewayId}`);
  }

  const existing = await loadGatewayRecord(id);
  const previous = resolveRecordConfig(existing);
  const nextMode = mode === 'live' || mode === 'sandbox'
    ? mode
    : previous.mode;
  const merged = mergeGatewayConfig(id, previous.config || {}, gatewayConfig || {});
  assertNanoUrl(id, merged);

  let encrypted = previous.encrypted;
  if (Object.keys(merged).length > 0) {
    encrypted = encryptGatewayConfig(merged);
  } else if (gatewayConfig && typeof gatewayConfig === 'object') {
    encrypted = previous.encrypted;
  }

  const values = {
    mode: nextMode,
    gateway_config_encrypted: encrypted || null,
    credentials_updated_at: new Date().toISOString(),
  };
  await saveSetting(paymentGatewaySettingKey(id), values);
  await denormalizeGatewayMode(id, nextMode);
  await refreshPaymentGatewayStatus();
  return toPublicGateway(id, await loadEnabledMap());
}

async function loadGatewayRuntimeConfig(gatewayId) {
  const record = await loadGatewayRecord(gatewayId);
  if (!record) return null;
  const { mode, config, encrypted } = resolveRecordConfig(record);
  if (!config || typeof config !== 'object') return null;
  return { mode, config, encrypted };
}

module.exports = {
  loadSetting,
  saveSetting,
  cleanConfig,
  mergeGatewayConfig,
  isGatewayConfigured,
  publicConfigFor,
  loadGatewayRecord,
  loadEnabledMap,
  toPublicGateway,
  listPublicGateways,
  refreshPaymentGatewayStatus,
  saveGatewaySettings,
  loadGatewayRuntimeConfig,
  paymentProviderId,
  isEncrypted,
};
