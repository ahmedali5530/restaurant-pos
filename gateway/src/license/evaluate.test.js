'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { evaluateLicense } = require('./evaluate');

const NOW = new Date('2026-11-28T12:00:00Z');

function baseLicense(overrides = {}) {
  return {
    v: 1,
    product: 'posr',
    status: 'active',
    expires_at: '2026-12-31T00:00:00Z',
    not_after: '2026-12-05T00:00:00Z',
    grace_days: 7,
    features: ['pos'],
    ...overrides,
  };
}

test('missing license → missing', () => {
  const result = evaluateLicense({ license: null, now: NOW });
  assert.equal(result.state, 'missing');
  assert.equal(result.reason, 'not_activated');
});

test('invalid signature → invalid', () => {
  const result = evaluateLicense({
    license: baseLicense(),
    verified: false,
    now: NOW,
  });
  assert.equal(result.state, 'invalid');
  assert.equal(result.reason, 'invalid_signature');
});

test('active within expiry → ok', () => {
  const result = evaluateLicense({
    license: baseLicense(),
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'ok');
  assert.equal(result.reason, 'active');
  assert.equal(result.stale_refresh, false);
});

test('past not_after but before expiry → ok with stale_refresh', () => {
  const result = evaluateLicense({
    license: baseLicense({
      not_after: '2026-11-20T00:00:00Z',
    }),
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'ok');
  assert.equal(result.stale_refresh, true);
  assert.equal(result.reason, 'stale_refresh');
});

test('past expires_at within grace → grace', () => {
  const result = evaluateLicense({
    license: baseLicense({
      expires_at: '2026-11-25T00:00:00Z',
      grace_days: 14,
      not_after: '2026-11-20T00:00:00Z',
    }),
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'grace');
  assert.equal(result.reason, 'past_expiry');
  assert.equal(result.stale_refresh, true);
});

test('past grace → locked expired', () => {
  const result = evaluateLicense({
    license: baseLicense({
      expires_at: '2026-11-01T00:00:00Z',
      grace_days: 7,
    }),
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'locked');
  assert.equal(result.reason, 'expired');
});

test('revoked wire flag → locked revoked', () => {
  const result = evaluateLicense({
    license: baseLicense({ status: 'revoked' }),
    revoked: true,
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'locked');
  assert.equal(result.reason, 'revoked');
});

test('suspended status → locked suspended', () => {
  const result = evaluateLicense({
    license: baseLicense({ status: 'suspended' }),
    revoked: true,
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'locked');
  assert.equal(result.reason, 'suspended');
});

test('status expired in payload → locked', () => {
  const result = evaluateLicense({
    license: baseLicense({ status: 'expired' }),
    verified: true,
    now: NOW,
  });
  assert.equal(result.state, 'locked');
  assert.equal(result.reason, 'expired');
});
