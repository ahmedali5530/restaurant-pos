'use strict';

const crypto = require('crypto');

const SECRET = process.env.GATEWAY_JWT_SECRET;
if (!SECRET) {
  throw new Error('GATEWAY_JWT_SECRET is required and has no default — set it in .env');
}
if (SECRET.length < 32) {
  throw new Error('GATEWAY_JWT_SECRET must be at least 32 characters');
}

const { SignJWT, jwtVerify } = require('jose');
const TTL = process.env.GATEWAY_JWT_TTL || '7d';
const key = crypto.createSecretKey(Buffer.from(SECRET, 'utf8'));

// Durable revocation store. Was previously an in-memory `Set` that was lost on
// every restart, allowing revoked sessions to be revalidated until their TTL
// expired. See ./revocation-store.js for details.
const revocation = require('./revocation-store');
const { parseTtlSeconds } = require('./jwt-ttl');

async function signSession({ userId, login }) {
  const jti = crypto.randomUUID();
  const token = await new SignJWT({
    sub: String(userId),
    login: String(login || ''),
    typ: 'pos_session',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TTL)
    .setJti(jti)
    .setIssuer('posr-gateway')
    .sign(key);

  return { token, jti, expiresIn: parseTtlSeconds(TTL) };
}

async function verifySession(token) {
  if (!token) {
    const err = new Error('Missing session token');
    err.status = 401;
    throw err;
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, key, {
      issuer: 'posr-gateway',
      algorithms: ['HS256'],
    }));
  } catch {
    const err = new Error('Invalid or expired session token');
    err.status = 401;
    throw err;
  }

  if (payload.typ !== 'pos_session') {
    const err = new Error('Invalid token type');
    err.status = 401;
    throw err;
  }

  if (payload.jti && (await revocation.isRevoked(payload.jti))) {
    const err = new Error('Session revoked');
    err.status = 401;
    throw err;
  }

  return payload;
}

async function revokeSession(jti, expiresAtSeconds) {
  if (!jti) return;
  await revocation.revoke(jti, expiresAtSeconds);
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

module.exports = {
  signSession,
  verifySession,
  revokeSession,
  extractBearer,
  // Exposed for wiring the Surreal client at boot (see gateway/server.js).
  _revocationStore: revocation,
};
