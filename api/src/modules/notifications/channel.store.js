'use strict';

const { getClient } = require('../../lib/surreal-client');
const { encrypt, decrypt } = require('../integrations/shared/token.crypto');
const { normalizeHttpsUrl, normalizeLanHttpUrl, assertLanHttpUrl, WHATSAPP_LAN_OPTIONS } = require('./safe-url');

const CHANNEL_KEYS = {
  email: 'notification_email',
  sms: 'notification_sms',
  whatsapp: 'notification_whatsapp',
};

const EMAIL_PROVIDERS = new Set(['smtp', 'gmail', 'outlook']);
const SMS_PROVIDERS = new Set(['twilio', 'vonage', 'messagebird', 'android', 'custom']);
const WHATSAPP_PROVIDERS = new Set(['twilio', 'meta', 'web', 'custom']);

const EMAIL_PRESETS = {
  gmail: { host: 'smtp.gmail.com', port: 587, secure: true },
  outlook: { host: 'smtp.office365.com', port: 587, secure: true },
};

const INBOUND_TEXT_LIMIT = 4000;

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function normalizeHost(value) {
  let host = String(value || '').trim();
  host = host.replace(/^(smtps?|https?):\/\//i, '');
  const slash = host.indexOf('/');
  if (slash !== -1) host = host.slice(0, slash);
  const colon = host.lastIndexOf(':');
  if (colon !== -1 && /^\d+$/.test(host.slice(colon + 1))) {
    host = host.slice(0, colon);
  }
  return host;
}

async function loadSetting(key) {
  const db = await getClient();
  const result = await db.query(
    `SELECT * FROM setting WHERE key = $key AND is_global = true LIMIT 1`,
    { key },
  );
  return rowsOf(result)[0] || null;
}

async function saveSetting(key, values) {
  const existing = await loadSetting(key);
  const db = await getClient();
  if (existing?.id) {
    await db.query(`UPDATE $id MERGE { values: $values }`, { id: existing.id, values });
  } else {
    await db.query(
      `CREATE setting CONTENT { key: $key, values: $values, is_global: true }`,
      { key, values },
    );
  }
}

function decryptField(value) {
  if (!value) return '';
  try {
    return decrypt(value) || '';
  } catch {
    return '';
  }
}

function keepSecret(inputValue, previousEncrypted) {
  if (typeof inputValue === 'string' && inputValue.trim()) {
    return encrypt(inputValue.trim());
  }
  return previousEncrypted || '';
}

function parseHeaders(value) {
  if (!value) return {};
  if (typeof value === 'object' && !Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(String(value));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

async function migrateLegacyChannel(channel) {
  if (channel === 'email') {
    const legacy = await loadSetting('notification_smtp');
    if (!legacy?.values) return null;
    const values = {
      provider: 'smtp',
      host: normalizeHost(legacy.values.host),
      port: Number(legacy.values.port) || 587,
      secure: Boolean(legacy.values.secure),
      username: String(legacy.values.username || '').trim(),
      from: String(legacy.values.from || '').trim(),
      password: legacy.values.password || '',
    };
    await saveSetting(CHANNEL_KEYS.email, values);
    return { values };
  }

  const legacy = await loadSetting('notification_twilio');
  if (!legacy?.values) return null;
  if (channel === 'sms' && String(legacy.values.smsFrom || '').trim()) {
    const values = {
      provider: 'twilio',
      accountSid: String(legacy.values.accountSid || '').trim(),
      from: String(legacy.values.smsFrom || '').trim(),
      authToken: legacy.values.authToken || '',
    };
    await saveSetting(CHANNEL_KEYS.sms, values);
    return { values };
  }
  if (channel === 'whatsapp' && String(legacy.values.whatsappFrom || '').trim()) {
    const values = {
      provider: 'twilio',
      accountSid: String(legacy.values.accountSid || '').trim(),
      from: String(legacy.values.whatsappFrom || '').trim(),
      authToken: legacy.values.authToken || '',
    };
    await saveSetting(CHANNEL_KEYS.whatsapp, values);
    return { values };
  }
  return null;
}

async function loadChannelRecord(channel) {
  const row = await loadSetting(CHANNEL_KEYS[channel]);
  if (row?.values) return row;
  return migrateLegacyChannel(channel);
}

function emailPublic(values = {}) {
  const provider = EMAIL_PROVIDERS.has(values.provider) ? values.provider : 'smtp';
  const preset = EMAIL_PRESETS[provider] || {};
  const host = normalizeHost(values.host || preset.host);
  const from = String(values.from || '').trim();
  return {
    channel: 'email',
    provider,
    host,
    port: Number(values.port || preset.port) || 587,
    secure: values.secure == null ? Boolean(preset.secure) : Boolean(values.secure),
    username: String(values.username || '').trim(),
    from,
    configured: Boolean(host && from),
    hasPassword: Boolean(values.password),
  };
}

function smsPublic(values = {}) {
  const provider = SMS_PROVIDERS.has(values.provider) ? values.provider : 'twilio';
  const from = String(values.from || '').trim();
  const base = { channel: 'sms', provider, from };
  if (provider === 'twilio') {
    const accountSid = String(values.accountSid || '').trim();
    return {
      ...base,
      accountSid,
      configured: Boolean(accountSid && from && values.authToken),
      hasAuthToken: Boolean(values.authToken),
    };
  }
  if (provider === 'vonage') {
    const apiKey = String(values.apiKey || '').trim();
    return {
      ...base,
      apiKey,
      configured: Boolean(apiKey && from && values.apiSecret),
      hasApiSecret: Boolean(values.apiSecret),
    };
  }
  if (provider === 'messagebird') {
    return {
      ...base,
      configured: Boolean(from && values.accessKey),
      hasAccessKey: Boolean(values.accessKey),
    };
  }
  if (provider === 'android') {
    const url = String(values.url || '').trim();
    return {
      ...base,
      url,
      configured: Boolean(url && values.authToken),
      hasAuthToken: Boolean(values.authToken),
    };
  }
  const url = String(values.url || '').trim();
  return {
    ...base,
    url,
    method: String(values.method || 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST',
    authHeader: String(values.authHeader || 'Authorization').trim() || 'Authorization',
    extraHeaders: String(values.extraHeadersPublic || '').trim(),
    bodyTemplate: String(values.bodyTemplate || '{"to":"{{to}}","body":"{{body}}","from":"{{from}}"}'),
    configured: Boolean(url),
    hasAuthToken: Boolean(values.authToken),
  };
}

function inboundText(value) {
  const text = String(value || '').trim();
  return text.length > INBOUND_TEXT_LIMIT ? text.slice(0, INBOUND_TEXT_LIMIT) : text;
}

function inboundEnabledOf(inputValue, previousValue) {
  if (inputValue == null) return Boolean(previousValue);
  if (typeof inputValue === 'string') {
    const flag = inputValue.trim().toLowerCase();
    return flag === 'true' || flag === '1' || flag === 'yes' || flag === 'on';
  }
  return Boolean(inputValue);
}

function inboundPublic(values = {}) {
  return {
    inboundEnabled: Boolean(values.inboundEnabled),
    greetingText: inboundText(values.greetingText),
    hoursText: inboundText(values.hoursText),
    helpText: inboundText(values.helpText),
  };
}

function whatsappPublic(values = {}) {
  const provider = WHATSAPP_PROVIDERS.has(values.provider) ? values.provider : 'twilio';
  const from = String(values.from || '').trim();
  const inbound = inboundPublic(values);
  const base = { channel: 'whatsapp', provider, from, ...inbound };
  if (provider === 'twilio') {
    const accountSid = String(values.accountSid || '').trim();
    return {
      ...base,
      accountSid,
      configured: Boolean(accountSid && from && values.authToken),
      hasAuthToken: Boolean(values.authToken),
    };
  }
  if (provider === 'meta') {
    const phoneNumberId = String(values.phoneNumberId || '').trim();
    return {
      ...base,
      phoneNumberId,
      wabaId: String(values.wabaId || '').trim(),
      configured: Boolean(phoneNumberId && values.accessToken),
      hasAccessToken: Boolean(values.accessToken),
    };
  }
  if (provider === 'web') {
    const url = String(values.url || '').trim();
    return {
      ...base,
      url,
      configured: Boolean(url && values.authToken),
      hasAuthToken: Boolean(values.authToken),
    };
  }
  const url = String(values.url || '').trim();
  return {
    ...base,
    url,
    method: String(values.method || 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST',
    authHeader: String(values.authHeader || 'Authorization').trim() || 'Authorization',
    extraHeaders: String(values.extraHeadersPublic || '').trim(),
    bodyTemplate: String(values.bodyTemplate || '{"to":"{{to}}","body":"{{body}}","from":"{{from}}"}'),
    configured: Boolean(url),
    hasAuthToken: Boolean(values.authToken),
  };
}

function publicConfig(channel, values = {}) {
  if (channel === 'email') return emailPublic(values);
  if (channel === 'sms') return smsPublic(values);
  return whatsappPublic(values);
}

function transportConfig(channel, values = {}) {
  const pub = publicConfig(channel, values);
  if (channel === 'email') {
    return { ...pub, password: decryptField(values.password) };
  }
  if (pub.provider === 'twilio') {
    return { ...pub, authToken: decryptField(values.authToken) };
  }
  if (pub.provider === 'vonage') {
    return { ...pub, apiSecret: decryptField(values.apiSecret) };
  }
  if (pub.provider === 'messagebird') {
    return { ...pub, accessKey: decryptField(values.accessKey) };
  }
  if (pub.provider === 'android' || pub.provider === 'web') {
    return { ...pub, authToken: decryptField(values.authToken) };
  }
  if (pub.provider === 'meta') {
    return { ...pub, accessToken: decryptField(values.accessToken) };
  }
  return {
    ...pub,
    authToken: decryptField(values.authToken),
    extraHeaders: decryptField(values.extraHeaders) || pub.extraHeaders || '',
  };
}

function nextEmailValues(input, prev) {
  const provider = EMAIL_PROVIDERS.has(input.provider) ? input.provider : (prev.provider || 'smtp');
  const preset = EMAIL_PRESETS[provider] || {};
  return {
    provider,
    host: normalizeHost(input.host ?? prev.host ?? preset.host),
    port: Number(input.port ?? prev.port ?? preset.port) || 587,
    secure: input.secure == null ? Boolean(prev.secure ?? preset.secure) : Boolean(input.secure),
    username: String(input.username ?? prev.username ?? '').trim(),
    from: String(input.from ?? prev.from ?? '').trim(),
    password: keepSecret(input.password, prev.password),
  };
}

function nextSmsValues(input, prev) {
  const provider = SMS_PROVIDERS.has(input.provider) ? input.provider : (prev.provider || 'twilio');
  const same = prev.provider === provider;
  const next = {
    provider,
    from: String(input.from ?? (same ? prev.from : '') ?? '').trim(),
  };
  if (provider === 'twilio') {
    next.accountSid = String(input.accountSid ?? (same ? prev.accountSid : '') ?? '').trim();
    next.authToken = keepSecret(input.authToken, same ? prev.authToken : '');
  } else if (provider === 'vonage') {
    next.apiKey = String(input.apiKey ?? (same ? prev.apiKey : '') ?? '').trim();
    next.apiSecret = keepSecret(input.apiSecret, same ? prev.apiSecret : '');
  } else if (provider === 'messagebird') {
    next.accessKey = keepSecret(input.accessKey, same ? prev.accessKey : '');
  } else if (provider === 'android') {
    const url = String(input.url ?? (same ? prev.url : '') ?? '').trim();
    next.url = url ? normalizeLanHttpUrl(url) : '';
    next.authToken = keepSecret(input.authToken, same ? prev.authToken : '');
  } else {
    const url = String(input.url ?? (same ? prev.url : '') ?? '').trim();
    if (url) normalizeHttpsUrl(url);
    next.url = url;
    next.method = String(input.method ?? (same ? prev.method : 'POST') ?? 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST';
    next.authHeader = String(input.authHeader ?? (same ? prev.authHeader : 'Authorization') ?? 'Authorization').trim() || 'Authorization';
    next.bodyTemplate = String(input.bodyTemplate ?? (same ? prev.bodyTemplate : '') ?? '').trim()
      || '{"to":"{{to}}","body":"{{body}}","from":"{{from}}"}';
    next.authToken = keepSecret(input.authToken, same ? prev.authToken : '');
    if (typeof input.extraHeaders === 'string' && input.extraHeaders.trim()) {
      next.extraHeaders = encrypt(JSON.stringify(parseHeaders(input.extraHeaders)));
      next.extraHeadersPublic = '';
    } else {
      next.extraHeaders = same ? (prev.extraHeaders || '') : '';
      next.extraHeadersPublic = '';
    }
  }
  return next;
}

function nextWhatsappValues(input, prev) {
  const provider = WHATSAPP_PROVIDERS.has(input.provider) ? input.provider : (prev.provider || 'twilio');
  const same = prev.provider === provider;
  const next = {
    provider,
    from: String(input.from ?? (same ? prev.from : '') ?? '').trim(),
  };
  if (provider === 'twilio') {
    next.accountSid = String(input.accountSid ?? (same ? prev.accountSid : '') ?? '').trim();
    next.authToken = keepSecret(input.authToken, same ? prev.authToken : '');
  } else if (provider === 'meta') {
    next.phoneNumberId = String(input.phoneNumberId ?? (same ? prev.phoneNumberId : '') ?? '').trim();
    next.wabaId = String(input.wabaId ?? (same ? prev.wabaId : '') ?? '').trim();
    next.accessToken = keepSecret(input.accessToken, same ? prev.accessToken : '');
  } else if (provider === 'web') {
    const url = String(input.url ?? (same ? prev.url : '') ?? '').trim();
    next.url = url ? normalizeLanHttpUrl(url, WHATSAPP_LAN_OPTIONS) : '';
    next.authToken = keepSecret(input.authToken, same ? prev.authToken : '');
  } else {
    const url = String(input.url ?? (same ? prev.url : '') ?? '').trim();
    if (url) normalizeHttpsUrl(url);
    next.url = url;
    next.method = String(input.method ?? (same ? prev.method : 'POST') ?? 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST';
    next.authHeader = String(input.authHeader ?? (same ? prev.authHeader : 'Authorization') ?? 'Authorization').trim() || 'Authorization';
    next.bodyTemplate = String(input.bodyTemplate ?? (same ? prev.bodyTemplate : '') ?? '').trim()
      || '{"to":"{{to}}","body":"{{body}}","from":"{{from}}"}';
    next.authToken = keepSecret(input.authToken, same ? prev.authToken : '');
    if (typeof input.extraHeaders === 'string' && input.extraHeaders.trim()) {
      next.extraHeaders = encrypt(JSON.stringify(parseHeaders(input.extraHeaders)));
      next.extraHeadersPublic = '';
    } else {
      next.extraHeaders = same ? (prev.extraHeaders || '') : '';
      next.extraHeadersPublic = '';
    }
  }
  next.inboundEnabled = inboundEnabledOf(input.inboundEnabled, prev.inboundEnabled);
  next.greetingText = inboundText(input.greetingText ?? prev.greetingText);
  next.hoursText = inboundText(input.hoursText ?? prev.hoursText);
  next.helpText = inboundText(input.helpText ?? prev.helpText);
  return next;
}

async function getPublicChannelConfig(channel) {
  const row = await loadChannelRecord(channel);
  return publicConfig(channel, row?.values || {});
}

async function getChannelTransportConfig(channel) {
  const row = await loadChannelRecord(channel);
  return transportConfig(channel, row?.values || {});
}

async function saveChannelConfig(channel, input) {
  const existing = await loadChannelRecord(channel);
  const prev = existing?.values || {};
  let next;
  if (channel === 'email') next = nextEmailValues(input || {}, prev);
  else if (channel === 'sms') next = nextSmsValues(input || {}, prev);
  else next = nextWhatsappValues(input || {}, prev);
  if (channel === 'sms' && next.provider === 'android' && next.url) {
    next.url = await assertLanHttpUrl(next.url);
  }
  if (channel === 'whatsapp' && next.provider === 'web' && next.url) {
    next.url = await assertLanHttpUrl(next.url, WHATSAPP_LAN_OPTIONS);
  }
  await saveSetting(CHANNEL_KEYS[channel], next);
  return publicConfig(channel, next);
}

module.exports = {
  CHANNEL_KEYS,
  EMAIL_PRESETS,
  getPublicChannelConfig,
  getChannelTransportConfig,
  saveChannelConfig,
  normalizeHost,
};
