'use strict';

/**
 * Shared POS session JWT verification for payment / print / tracking sidecars.
 * Must use the same GATEWAY_JWT_SECRET as the gateway service.
 */

const crypto = require('crypto');
const { jwtVerify } = require('jose');

function getSecretKey() {
  const secret = process.env.GATEWAY_JWT_SECRET || process.env.POS_SESSION_SECRET;
  if (!secret) {
    return null;
  }
  return crypto.createSecretKey(Buffer.from(secret, 'utf8'));
}

function authRequired() {
  const flag = process.env.GATEWAY_AUTH_REQUIRED;
  if (flag === undefined || flag === '') {
    return Boolean(getSecretKey());
  }
  return flag === '1' || flag === 'true' || flag === 'yes';
}

function parseBearerHeader(header) {
  const value = String(header || '');
  if (value.length < 8) return null;
  if (value.slice(0, 6).toLowerCase() !== 'bearer') return null;
  let i = 6;
  const first = value.charCodeAt(i);
  if (first !== 32 && first !== 9) return null;
  while (i < value.length) {
    const code = value.charCodeAt(i);
    if (code !== 32 && code !== 9) break;
    i += 1;
  }
  const token = value.slice(i).trim();
  return token || null;
}

function extractBearer(req) {
  const header = req.get?.('authorization') || req.headers?.authorization || '';
  const bearer = parseBearerHeader(header);
  if (bearer) return bearer;
  const queryToken = req.query?.token;
  if (typeof queryToken === 'string' && queryToken) return queryToken;
  return null;
}

function createSessionAuthMiddleware(options = {}) {
  const optional = Boolean(options.optional);

  return async function sessionAuthMiddleware(req, res, next) {
    if (!authRequired()) {
      return next();
    }

    const key = getSecretKey();
    if (!key) {
      return res.status(503).json({
        ok: false,
        error: 'Session auth misconfigured (GATEWAY_JWT_SECRET missing)',
      });
    }

    const token = extractBearer(req);
    if (!token) {
      if (optional) return next();
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }

    try {
      const { payload } = await jwtVerify(token, key, {
        issuer: 'posr-gateway',
        algorithms: ['HS256'],
      });
      if (payload.typ !== 'pos_session') {
        return res.status(401).json({ ok: false, error: 'Invalid token type' });
      }
      req.posSession = payload;
      return next();
    } catch {
      return res.status(401).json({ ok: false, error: 'Invalid or expired session' });
    }
  };
}

function createCorsOriginDelegate() {
  const raw =
    process.env.WHATSAPP_ALLOWED_ORIGINS ||
    process.env.PAYMENT_ALLOWED_ORIGINS ||
    process.env.GATEWAY_ALLOWED_ORIGINS ||
    process.env.ALLOWED_ORIGINS ||
    '';
  const allowed = String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return function originDelegate(origin, cb) {
    if (!origin) {
      return cb(null, true);
    }
    if (allowed.includes('*') || allowed.includes(origin)) {
      return cb(null, true);
    }
    return cb(null, false);
  };
}

function timingSafeEqualString(left, right) {
  const a = Buffer.from(String(left || ''), 'utf8');
  const b = Buffer.from(String(right || ''), 'utf8');
  if (a.length !== b.length) {
    crypto.timingSafeEqual(a, a);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function createApiKeyOrSessionMiddleware() {
  const sessionAuth = createSessionAuthMiddleware();
  return function apiKeyOrSession(req, res, next) {
    const expected = String(process.env.WHATSAPP_API_KEY || '').trim();
    const token = extractBearer(req);
    if (expected && token && timingSafeEqualString(token, expected)) {
      req.whatsappAuth = 'api_key';
      return next();
    }
    if (!expected && !authRequired()) {
      return res.status(503).json({
        ok: false,
        error: 'WhatsApp sidecar auth misconfigured (WHATSAPP_API_KEY missing)',
      });
    }
    return sessionAuth(req, res, next);
  };
}

module.exports = {
  createSessionAuthMiddleware,
  createCorsOriginDelegate,
  createApiKeyOrSessionMiddleware,
  authRequired,
  extractBearer,
};
