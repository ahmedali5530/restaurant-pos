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
    // Default on when a secret is configured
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
  // Optional hook: services can register a denial callback to log to their
  // own audit store. The gateway uses this to write to the audit_log table.
  // If unset, denials are not logged (only the 401 response is sent).
  const onDenied = typeof options.onDenied === 'function' ? options.onDenied : null;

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
      if (onDenied) {
        try { await onDenied(req, 401, 'No bearer token'); } catch {}
      }
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }

    try {
      const { payload } = await jwtVerify(token, key, {
        issuer: 'posr-gateway',
        algorithms: ['HS256'],
      });
      if (payload.typ !== 'pos_session') {
        if (onDenied) {
          try { await onDenied(req, 401, 'Invalid token type'); } catch {}
        }
        return res.status(401).json({ ok: false, error: 'Invalid token type' });
      }
      req.posSession = payload;
      return next();
    } catch {
      if (onDenied) {
        try { await onDenied(req, 401, 'Invalid or expired session'); } catch {}
      }
      return res.status(401).json({ ok: false, error: 'Invalid or expired session' });
    }
  };
}

function isPosrLanUiOrigin(origin) {
  try {
    return new URL(origin).port === '5173';
  } catch {
    return false;
  }
}

function createCorsOriginDelegate() {
  const raw =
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
    if (allowed.includes('*') || allowed.includes(origin) || isPosrLanUiOrigin(origin)) {
      return cb(null, true);
    }
    return cb(null, false);
  };
}

module.exports = {
  createSessionAuthMiddleware,
  createCorsOriginDelegate,
  authRequired,
  extractBearer,
};
