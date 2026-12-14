'use strict';

const { blake2b } = require('./blake2b');

/** Nano's base32 alphabet (no 0, 2, l, v). */
const ALPHABET = '13456789abcdefghijkmnopqrstuwxyz';
const ADDRESS_PREFIX = 'nano_';
const ADDRESS_BODY_RE = /^[13][13456789abcdefghijkmnopqrstuwxyz]{59}$/;

function decodeBase32(text) {
  let value = 0n;
  for (const ch of text) {
    const index = ALPHABET.indexOf(ch);
    if (index < 0) return null;
    value = (value << 5n) | BigInt(index);
  }
  return value;
}

function bigIntToBytes(value, length) {
  const out = new Uint8Array(length);
  let v = value;
  for (let i = length - 1; i >= 0; i -= 1) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

/**
 * Decodes a `nano_` address into its 32-byte public key, verifying the
 * 40-bit BLAKE2b checksum. Returns null for anything that is not a valid
 * address. Only the `nano_` prefix is accepted (legacy `xrb_` is rejected so
 * the merchant config stays in one canonical form).
 *
 * @param {string} address
 * @returns {Uint8Array | null}
 */
function decodeNanoAddress(address) {
  if (typeof address !== 'string' || !address.startsWith(ADDRESS_PREFIX)) {
    return null;
  }
  const body = address.slice(ADDRESS_PREFIX.length);
  if (!ADDRESS_BODY_RE.test(body)) {
    return null;
  }

  // 52 chars = 260 bits: 4 zero padding bits + 256-bit public key.
  const keyValue = decodeBase32(body.slice(0, 52));
  const checksumValue = decodeBase32(body.slice(52));
  if (keyValue === null || checksumValue === null) return null;
  if (keyValue >> 256n !== 0n) return null;

  const publicKey = bigIntToBytes(keyValue, 32);
  const checksum = bigIntToBytes(checksumValue, 5);
  const expected = blake2b(publicKey, 5).reverse();

  for (let i = 0; i < 5; i += 1) {
    if (checksum[i] !== expected[i]) return null;
  }
  return publicKey;
}

function isValidNanoAddress(address) {
  return decodeNanoAddress(address) !== null;
}

module.exports = {
  ADDRESS_PREFIX,
  decodeNanoAddress,
  isValidNanoAddress,
};
