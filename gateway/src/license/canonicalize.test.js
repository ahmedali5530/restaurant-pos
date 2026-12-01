'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { canonicalize, sortKeys } = require('./canonicalize');

test('canonicalize sorts object keys recursively', () => {
  const payload = {
    status: 'active',
    v: 1,
    features: ['a', 'b'],
    expires_at: '2026-12-01T00:00:00Z',
  };
  assert.equal(
    canonicalize(payload),
    '{"expires_at":"2026-12-01T00:00:00Z","features":["a","b"],"status":"active","v":1}'
  );
});

test('canonicalize does not escape unicode or slashes', () => {
  const payload = { product: 'café/posr', v: 1 };
  assert.equal(canonicalize(payload), '{"product":"café/posr","v":1}');
});

test('sortKeys leaves list arrays intact', () => {
  assert.deepEqual(sortKeys({ features: ['z', 'a'] }), { features: ['z', 'a'] });
});

test('canonicalize rejects non-objects', () => {
  assert.throws(() => canonicalize(null), /must be an object/);
  assert.throws(() => canonicalize([]), /must be an object/);
});
