'use strict';

/**
 * Tests for webhook callback URL helpers (HMAC token + public callback base).
 *
 * Run from the payments service directory:
 *   node --test src/lib/intent.utils.test.js
 */

const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const ENV_KEYS = [
  'PAYMENT_BASE_URL',
  'PAYMENT_CALLBACK_BASE_URL',
  'VITE_PAYMENT_SERVER_URL',
  'VITE_PAYMENT_CALLBACK_SERVER_URL',
  'PAYMENT_WEBHOOK_TOKEN_SECRET',
  'GATEWAY_JWT_SECRET',
  'PAYMENT_ALLOW_LOCALHOST_CALLBACKS',
  'PAYMENT_PORT',
];

const saved = {};

beforeEach(() => {
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  delete require.cache[require.resolve('./intent.utils.js')];
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = saved[key];
    }
  }
  delete require.cache[require.resolve('./intent.utils.js')];
});

function load() {
  return require('./intent.utils.js');
}

test('getPaymentCallbackBaseUrl prefers PAYMENT_CALLBACK_BASE_URL', () => {
  process.env.PAYMENT_BASE_URL = 'http://localhost:3134';
  process.env.PAYMENT_CALLBACK_BASE_URL = 'https://callbacks.example.com';
  const { getPaymentCallbackBaseUrl } = load();
  assert.equal(getPaymentCallbackBaseUrl(), 'https://callbacks.example.com');
});

test('getPaymentCallbackBaseUrl falls back to VITE_PAYMENT_CALLBACK_SERVER_URL', () => {
  process.env.PAYMENT_BASE_URL = 'http://localhost:3134';
  process.env.VITE_PAYMENT_CALLBACK_SERVER_URL = 'https://vite-callback.example.com/';
  const { getPaymentCallbackBaseUrl } = load();
  assert.equal(getPaymentCallbackBaseUrl(), 'https://vite-callback.example.com');
});

test('buildWebhookCallbackToken is deterministic HMAC hex', () => {
  process.env.GATEWAY_JWT_SECRET = 'test-secret-at-least-32-chars-long!!';
  const { buildWebhookCallbackToken, verifyWebhookCallbackToken } = load();
  const a = buildWebhookCallbackToken('mpesa', 'order:42');
  const b = buildWebhookCallbackToken('mpesa', 'order:42');
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.equal(verifyWebhookCallbackToken('mpesa', 'order:42', a), true);
  assert.equal(verifyWebhookCallbackToken('mpesa', 'order:42', '0'.repeat(64)), false);
  assert.equal(verifyWebhookCallbackToken('mpesa', 'order:42', ''), false);
  assert.equal(verifyWebhookCallbackToken('mpesa', 'order:99', a), false);
});

test('PAYMENT_WEBHOOK_TOKEN_SECRET overrides GATEWAY_JWT_SECRET', () => {
  process.env.GATEWAY_JWT_SECRET = 'jwt-secret-aaaaaaaaaaaaaaaaaaaa';
  process.env.PAYMENT_WEBHOOK_TOKEN_SECRET = 'webhook-secret-bbbbbbbbbbbbbbbb';
  const { buildWebhookCallbackToken } = load();
  const withWebhookSecret = buildWebhookCallbackToken('mpesa', 'order:1');

  delete process.env.PAYMENT_WEBHOOK_TOKEN_SECRET;
  delete require.cache[require.resolve('./intent.utils.js')];
  const { buildWebhookCallbackToken: buildWithJwt } = require('./intent.utils.js');
  const withJwtOnly = buildWithJwt('mpesa', 'order:1');
  assert.notEqual(withWebhookSecret, withJwtOnly);
});

test('buildGatewayWebhookCallbackUrl appends HMAC token path segment', () => {
  process.env.PAYMENT_CALLBACK_BASE_URL = 'https://pay.example.com';
  process.env.GATEWAY_JWT_SECRET = 'test-secret-at-least-32-chars-long!!';
  const {
    buildGatewayWebhookCallbackUrl,
    buildWebhookCallbackToken,
  } = load();
  const token = buildWebhookCallbackToken('mpesa', 'abc');
  const url = buildGatewayWebhookCallbackUrl('mpesa', 'abc');
  assert.equal(
    url,
    `https://pay.example.com/webhooks/mpesa/${encodeURIComponent('order:abc')}/${token}`
  );
});

test('buildMpesaWebhookCallbackUrl rejects loopback callback base by default', () => {
  process.env.PAYMENT_BASE_URL = 'http://localhost:3134';
  process.env.GATEWAY_JWT_SECRET = 'test-secret-at-least-32-chars-long!!';
  const { buildMpesaWebhookCallbackUrl } = load();
  assert.throws(
    () => buildMpesaWebhookCallbackUrl('order:1'),
    /loopback/
  );
});

test('buildMpesaWebhookCallbackUrl allows loopback when flag set', () => {
  process.env.PAYMENT_BASE_URL = 'http://localhost:3134';
  process.env.GATEWAY_JWT_SECRET = 'test-secret-at-least-32-chars-long!!';
  process.env.PAYMENT_ALLOW_LOCALHOST_CALLBACKS = 'true';
  const { buildMpesaWebhookCallbackUrl, buildWebhookCallbackToken } = load();
  const token = buildWebhookCallbackToken('mpesa', 'order:1');
  assert.equal(
    buildMpesaWebhookCallbackUrl('order:1'),
    `http://localhost:3134/webhooks/mpesa/${encodeURIComponent('order:1')}/${token}`
  );
});

test('requiresWebhookCallbackToken only for mpesa and telebirr', () => {
  const { requiresWebhookCallbackToken } = load();
  assert.equal(requiresWebhookCallbackToken('mpesa'), true);
  assert.equal(requiresWebhookCallbackToken('telebirr'), true);
  assert.equal(requiresWebhookCallbackToken('stripe'), false);
  assert.equal(requiresWebhookCallbackToken('jazzcash'), false);
});
