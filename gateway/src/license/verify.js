'use strict';

const crypto = require('node:crypto');
const { canonicalize } = require('./canonicalize');

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

/**
 * Build a KeyObject for an Ed25519 public key given as raw 32-byte base64
 * (CRM LICENSE public key format) or already-PEM/SPKI.
 * @param {string} publicKeyBase64
 * @returns {crypto.KeyObject}
 */
function publicKeyFromBase64(publicKeyBase64) {
  const raw = String(publicKeyBase64 || '').trim();
  if (!raw) {
    throw new Error('LICENSE_PUBLIC_KEY is empty');
  }

  if (raw.includes('BEGIN PUBLIC KEY')) {
    return crypto.createPublicKey(raw);
  }

  const decoded = Buffer.from(raw, 'base64');
  if (decoded.length === 32) {
    const spki = Buffer.concat([ED25519_SPKI_PREFIX, decoded]);
    return crypto.createPublicKey({ key: spki, format: 'der', type: 'spki' });
  }

  // Already SPKI DER (44 bytes typical for Ed25519)
  try {
    return crypto.createPublicKey({ key: decoded, format: 'der', type: 'spki' });
  } catch {
    throw new Error('LICENSE_PUBLIC_KEY must be raw Ed25519 (32-byte) base64 or SPKI/PEM');
  }
}

/**
 * Verify an Ed25519 detached signature over the canonical license JSON.
 * @param {Record<string, any>} license
 * @param {string} signatureBase64
 * @param {string} publicKeyBase64
 * @returns {boolean}
 */
function verifyLicense(license, signatureBase64, publicKeyBase64) {
  const signature = Buffer.from(String(signatureBase64 || ''), 'base64');
  if (signature.length !== 64) {
    return false;
  }

  let key;
  try {
    key = publicKeyFromBase64(publicKeyBase64);
  } catch {
    return false;
  }

  let canonical;
  try {
    canonical = canonicalize(license);
  } catch {
    return false;
  }

  try {
    return crypto.verify(null, Buffer.from(canonical, 'utf8'), key, signature);
  } catch {
    return false;
  }
}

module.exports = {
  publicKeyFromBase64,
  verifyLicense,
};
