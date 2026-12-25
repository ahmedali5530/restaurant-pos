'use strict';

/**
 * Shared SurrealDB client for the API server.
 * Follows the same pattern as the payments/sync-service.
 * Lazy-connects and reuses a single session per process.
 *
 * Authenticate through connect() so the SDK can renew the session when the
 * access token expires or the socket reconnects. Explicit signin() disables
 * that renewal path and later queries run as anonymous.
 *
 * A cached session can still look connected after SurrealDB restarts or the
 * token is rejected. Queries that fail with InvalidAuth drop the cache and
 * retry once on a fresh session.
 */

const DB_URL = process.env.SURREAL_URL || 'ws://localhost:8000/rpc';
const DB_NS = process.env.SURREAL_NS || 'posr';
const DB_NAME = process.env.SURREAL_DB || 'posr';
const DB_USER = process.env.SURREAL_USER;
const DB_PASS = process.env.SURREAL_PASS;
if (!DB_USER || !DB_PASS) {
  throw new Error('SURREAL_USER and SURREAL_PASS are required and have no default — set them in api/.env');
}
if (DB_USER === 'root' && DB_PASS === 'root') {
  console.warn(
    'SURREAL_USER/SURREAL_PASS are root/root — allowed for an existing datastore; change them for new installs'
  );
}

const WS = require('ws');
const { Surreal } = require('surrealdb');

if (typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = WS;
}

const CONNECT_TIMEOUT_MS = Number(process.env.SURREAL_CONNECT_TIMEOUT_MS || 10000);

let clientPromise = null;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    }),
  ]);
}

function clientIsUsable(client) {
  return Boolean(client?.isConnected && client?.accessToken);
}

function isSurrealAuthError(err) {
  if (!err) return false;
  const message = String(err.message || err).toLowerCase();
  const kind = String(
    err.kind ||
    err.details?.kind ||
    err.details?.details?.kind ||
    ''
  ).toLowerCase();
  return (
    kind.includes('auth') ||
    message.includes('problem with authentication') ||
    message.includes('invalidauth')
  );
}

async function closeClient(client) {
  if (!client) return;
  try {
    await client.close();
  } catch {
    // The socket may already be gone.
  }
}

async function dropCachedClient() {
  const pending = clientPromise;
  clientPromise = null;
  if (!pending) return;
  try {
    await closeClient(await pending);
  } catch {
    // Ignore a failed in-flight connect; the next caller will retry.
  }
}

function attachAuthRetry(client) {
  if (client.__authRetryAttached) return client;
  const originalQuery = client.query.bind(client);
  client.query = async (...args) => {
    try {
      return await originalQuery(...args);
    } catch (err) {
      if (!isSurrealAuthError(err) || client.__retriedAuth) throw err;
      client.__retriedAuth = true;
      await dropCachedClient();
      const fresh = await getClient();
      if (fresh === client) throw err;
      return fresh.query(...args);
    }
  };
  client.__authRetryAttached = true;
  return client;
}

async function createClient() {
  const client = new Surreal();
  try {
    await withTimeout(
      client.connect(DB_URL, {
        namespace: DB_NS,
        database: DB_NAME,
        authentication: {
          username: DB_USER,
          password: DB_PASS,
        },
      }),
      CONNECT_TIMEOUT_MS,
      `SurrealDB connect (${DB_URL})`
    );

    await withTimeout(
      client.query('RETURN true'),
      CONNECT_TIMEOUT_MS,
      'SurrealDB auth check'
    );
  } catch (err) {
    await closeClient(client);
    throw err;
  }

  client.subscribe('auth', (tokens) => {
    if (!tokens && clientPromise) {
      void dropCachedClient();
    }
  });
  client.subscribe('disconnected', () => {
    if (clientPromise) {
      void dropCachedClient();
    }
  });

  return attachAuthRetry(client);
}

async function getClient() {
  if (clientPromise) {
    try {
      const existing = await clientPromise;
      if (clientIsUsable(existing)) {
        return existing;
      }
    } catch {
      // Fall through and open a fresh session.
    }
    await dropCachedClient();
  }

  clientPromise = createClient().catch((err) => {
    clientPromise = null;
    throw err;
  });

  return clientPromise;
}

module.exports = { getClient, isSurrealAuthError };
