'use strict';

const crypto = require('crypto');

function timingSafeEqualString(left, right) {
  const a = Buffer.from(String(left || ''), 'utf8');
  const b = Buffer.from(String(right || ''), 'utf8');
  if (a.length !== b.length) {
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function timingSafeEqualBuffer(left, right) {
  const a = Buffer.isBuffer(left) ? left : Buffer.from(String(left || ''), 'utf8');
  const b = Buffer.isBuffer(right) ? right : Buffer.from(String(right || ''), 'utf8');
  if (a.length !== b.length) {
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function metaAppSecret() {
  return String(process.env.WHATSAPP_META_APP_SECRET || '').trim();
}

function metaVerifyToken() {
  return String(process.env.WHATSAPP_META_VERIFY_TOKEN || '').trim();
}

function verifyMetaChallenge({ mode, token, challenge }) {
  const expected = metaVerifyToken();
  if (!expected) return { ok: false, status: 403, error: 'Meta verify token is not configured' };
  if (String(mode || '') !== 'subscribe') {
    return { ok: false, status: 403, error: 'Invalid hub mode' };
  }
  if (!timingSafeEqualString(token, expected)) {
    return { ok: false, status: 403, error: 'Invalid verify token' };
  }
  return { ok: true, challenge: String(challenge ?? '') };
}

function verifyMetaSignature(rawBody, signatureHeader, appSecret = metaAppSecret()) {
  const secret = String(appSecret || '').trim();
  const header = String(signatureHeader || '').trim();
  if (!secret || !header || rawBody == null) return false;
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const digest = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expected = `sha256=${digest}`;
  return timingSafeEqualString(header, expected);
}

function twilioSignaturePayload(url, params = {}) {
  const keys = Object.keys(params).sort();
  let payload = String(url || '');
  for (const key of keys) {
    const value = params[key];
    payload += key + (value == null ? '' : String(value));
  }
  return payload;
}

function computeTwilioSignature(url, params, authToken) {
  return crypto
    .createHmac('sha1', String(authToken || ''))
    .update(twilioSignaturePayload(url, params), 'utf8')
    .digest('base64');
}

function verifyTwilioSignature({ url, params, signature, authToken }) {
  const token = String(authToken || '').trim();
  const header = String(signature || '').trim();
  if (!token || !header || !url) return false;
  const expected = computeTwilioSignature(url, params || {}, token);
  return timingSafeEqualBuffer(expected, header);
}

function requestPublicUrl(req) {
  const configured = String(
    process.env.WHATSAPP_WEBHOOK_BASE_URL || process.env.API_PUBLIC_URL || '',
  ).trim().replace(/\/$/, '');
  if (configured) {
    return `${configured}${req.originalUrl || req.url || ''}`;
  }
  const proto = String(req.get?.('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const host = String(req.get?.('x-forwarded-host') || req.get?.('host') || '').split(',')[0].trim();
  return `${proto}://${host}${req.originalUrl || req.url || ''}`;
}

function parseBearer(header) {
  const value = String(header || '');
  if (value.length < 8) return '';
  if (value.slice(0, 6).toLowerCase() !== 'bearer') return '';
  return value.slice(6).trim();
}

function extractSidecarApiKey(req) {
  const bearer = parseBearer(req.get?.('authorization') || req.headers?.authorization || '');
  if (bearer) return bearer;
  const headerKey = String(req.get?.('x-api-key') || req.headers?.['x-api-key'] || '').trim();
  return headerKey;
}

function sidecarApiKeys(config) {
  const keys = [];
  const envKey = String(process.env.WHATSAPP_API_KEY || '').trim();
  if (envKey) keys.push(envKey);
  if (config && config.provider === 'web') {
    const saved = String(config.authToken || '').trim();
    if (saved) keys.push(saved);
  }
  return keys;
}

function verifySidecarApiKey(presented, config) {
  const token = String(presented || '').trim();
  if (!token) return false;
  return sidecarApiKeys(config).some((expected) => timingSafeEqualString(token, expected));
}

module.exports = {
  timingSafeEqualString,
  metaAppSecret,
  metaVerifyToken,
  verifyMetaChallenge,
  verifyMetaSignature,
  twilioSignaturePayload,
  computeTwilioSignature,
  verifyTwilioSignature,
  requestPublicUrl,
  extractSidecarApiKey,
  sidecarApiKeys,
  verifySidecarApiKey,
};
