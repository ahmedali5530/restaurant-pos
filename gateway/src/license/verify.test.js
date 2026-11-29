'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { canonicalize } = require('./canonicalize');
const { verifyLicense, publicKeyFromBase64 } = require('./verify');

function generatePair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  // Raw 32-byte key is the last 32 bytes of SPKI DER for Ed25519.
  const rawPublic = spki.subarray(spki.length - 32);
  return {
    publicKeyBase64: rawPublic.toString('base64'),
    privateKey,
    publicKey,
  };
}

function sign(privateKey, payload) {
  const canonical = canonicalize(payload);
  const sig = crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKey);
  return sig.toString('base64');
}

test('publicKeyFromBase64 accepts raw 32-byte base64', () => {
  const { publicKeyBase64 } = generatePair();
  const key = publicKeyFromBase64(publicKeyBase64);
  assert.equal(key.asymmetricKeyType, 'ed25519');
});

test('verifyLicense accepts a valid signature', () => {
  const { publicKeyBase64, privateKey } = generatePair();
  const license = {
    v: 1,
    product: 'posr',
    status: 'active',
    expires_at: '2026-12-01T00:00:00Z',
    not_after: '2026-11-29T00:00:00Z',
    grace_days: 7,
    features: [],
  };
  const signature = sign(privateKey, license);
  assert.equal(verifyLicense(license, signature, publicKeyBase64), true);
});

test('verifyLicense rejects tampered payload', () => {
  const { publicKeyBase64, privateKey } = generatePair();
  const license = {
    v: 1,
    product: 'posr',
    status: 'active',
    expires_at: '2026-12-01T00:00:00Z',
    grace_days: 7,
  };
  const signature = sign(privateKey, license);
  const tampered = { ...license, status: 'revoked' };
  assert.equal(verifyLicense(tampered, signature, publicKeyBase64), false);
});

test('verifyLicense rejects bad signature length', () => {
  const { publicKeyBase64 } = generatePair();
  assert.equal(verifyLicense({ v: 1 }, 'aaaa', publicKeyBase64), false);
});
