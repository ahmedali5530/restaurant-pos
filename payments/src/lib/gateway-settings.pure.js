'use strict';

const {
  GATEWAY_SECRET_KEYS,
  GATEWAY_CONFIG_KEYS,
} = require('./gateway-ids');

function mergeGatewayConfig(gatewayId, previous, incoming) {
  const secrets = new Set(GATEWAY_SECRET_KEYS[gatewayId] || []);
  const next = { ...(previous && typeof previous === 'object' ? previous : {}) };
  const source = incoming && typeof incoming === 'object' && !Array.isArray(incoming) ? incoming : {};
  for (const key of GATEWAY_CONFIG_KEYS) {
    if (!(key in source)) continue;
    const text = source[key] == null ? '' : String(source[key]).trim();
    if (!text) {
      if (secrets.has(key)) continue;
      delete next[key];
      continue;
    }
    next[key] = text;
  }
  return next;
}

function publicConfigFor(gatewayId, config) {
  const secrets = new Set(GATEWAY_SECRET_KEYS[gatewayId] || []);
  const publicConfig = {};
  const hasSecrets = {};
  const source = config && typeof config === 'object' ? config : {};
  for (const key of GATEWAY_CONFIG_KEYS) {
    const value = source[key] == null ? '' : String(source[key]).trim();
    if (secrets.has(key)) {
      hasSecrets[key] = Boolean(value);
      continue;
    }
    if (value) publicConfig[key] = value;
  }
  return { publicConfig, hasSecrets };
}

module.exports = {
  mergeGatewayConfig,
  publicConfigFor,
};
