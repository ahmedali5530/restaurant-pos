'use strict';

// GATEWAY_JWT_TTL is handed to jose's setExpirationTime, which accepts more
// than "<n>[smhd]". `expiresIn` (sent to the SPA and used by the self-order
// payment client to cache its service token) must match the signed `exp`.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseTtlSeconds } = require('./jwt-ttl');

test('compact forms keep their meaning', () => {
  assert.equal(parseTtlSeconds('7d'), 7 * 86400);
  assert.equal(parseTtlSeconds('12h'), 12 * 3600);
  assert.equal(parseTtlSeconds('30m'), 30 * 60);
  assert.equal(parseTtlSeconds('45s'), 45);
  assert.equal(parseTtlSeconds('900'), 900);
});

test('empty or unparseable falls back to 7 days', () => {
  assert.equal(parseTtlSeconds(''), 7 * 86400);
  assert.equal(parseTtlSeconds(undefined), 7 * 86400);
  assert.equal(parseTtlSeconds('soon'), 7 * 86400);
});

test('week and year units are read like jose reads them', () => {
  assert.equal(parseTtlSeconds('1w'), 7 * 86400);
  assert.equal(parseTtlSeconds('2 weeks'), 14 * 86400);
  assert.equal(parseTtlSeconds('1y'), Math.round(365.25 * 86400));
});

test('spelled-out and spaced units are not mistaken for 7 days', () => {
  assert.equal(parseTtlSeconds('12 hours'), 12 * 3600);
  assert.equal(parseTtlSeconds('90 mins'), 90 * 60);
  assert.equal(parseTtlSeconds('1 day'), 86400);
  assert.equal(parseTtlSeconds('1.5h'), 5400);
});
