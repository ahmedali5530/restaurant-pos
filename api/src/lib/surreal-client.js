'use strict';

/**
 * Shared SurrealDB client for the API server.
 * Follows the same pattern as the payments/sync-service.
 * Lazy-connects and reuses a single session per process.
 *
 * Authenticate through connect() so the SDK can renew the session when the
 * access token expires or the socket reconnects. Explicit signin() disables
 * that renewal path and later queries run as anonymous.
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

async function createClient() {
  const client = new Surreal();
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

  return client;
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

module.exports = { getClient };
