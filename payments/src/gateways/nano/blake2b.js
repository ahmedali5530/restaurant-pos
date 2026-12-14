'use strict';

/**
 * Minimal BLAKE2b (RFC 7693), unkeyed, variable output length (1..64 bytes).
 *
 * Node's crypto only exposes fixed-length `blake2b512`, but Nano address
 * checksums use a 5-byte digest, and BLAKE2b's output length is part of the
 * parameter block (a 5-byte digest is not a truncated 64-byte digest).
 * Inputs here are tiny (32-byte public keys), so a BigInt implementation is
 * plenty fast and easy to audit.
 */

const MASK64 = (1n << 64n) - 1n;

const IV = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
];

const SIGMA = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
];

function rotr64(x, n) {
  return ((x >> BigInt(n)) | (x << BigInt(64 - n))) & MASK64;
}

function readUint64LE(bytes, offset) {
  let v = 0n;
  for (let i = 7; i >= 0; i -= 1) {
    v = (v << 8n) | BigInt(bytes[offset + i]);
  }
  return v;
}

function compress(h, block, counter, isLast) {
  const v = h.concat(IV);
  v[12] ^= counter & MASK64;
  v[13] ^= (counter >> 64n) & MASK64;
  if (isLast) v[14] ^= MASK64;

  const m = [];
  for (let i = 0; i < 16; i += 1) m.push(readUint64LE(block, i * 8));

  const g = (a, b, c, d, x, y) => {
    v[a] = (v[a] + v[b] + x) & MASK64;
    v[d] = rotr64(v[d] ^ v[a], 32);
    v[c] = (v[c] + v[d]) & MASK64;
    v[b] = rotr64(v[b] ^ v[c], 24);
    v[a] = (v[a] + v[b] + y) & MASK64;
    v[d] = rotr64(v[d] ^ v[a], 16);
    v[c] = (v[c] + v[d]) & MASK64;
    v[b] = rotr64(v[b] ^ v[c], 63);
  };

  for (let r = 0; r < 12; r += 1) {
    const s = SIGMA[r % 10];
    g(0, 4, 8, 12, m[s[0]], m[s[1]]);
    g(1, 5, 9, 13, m[s[2]], m[s[3]]);
    g(2, 6, 10, 14, m[s[4]], m[s[5]]);
    g(3, 7, 11, 15, m[s[6]], m[s[7]]);
    g(0, 5, 10, 15, m[s[8]], m[s[9]]);
    g(1, 6, 11, 12, m[s[10]], m[s[11]]);
    g(2, 7, 8, 13, m[s[12]], m[s[13]]);
    g(3, 4, 9, 14, m[s[14]], m[s[15]]);
  }

  for (let i = 0; i < 8; i += 1) {
    h[i] = h[i] ^ v[i] ^ v[i + 8];
  }
}

/**
 * @param {Uint8Array} input
 * @param {number} outLen digest length in bytes (1..64)
 * @returns {Uint8Array}
 */
function blake2b(input, outLen = 64) {
  if (!Number.isInteger(outLen) || outLen < 1 || outLen > 64) {
    throw new Error('blake2b output length must be 1..64 bytes');
  }
  const data = input instanceof Uint8Array ? input : Uint8Array.from(input);
  const h = IV.slice();
  // Parameter block word 0: digest length, key length 0, fanout 1, depth 1.
  h[0] ^= 0x01010000n ^ BigInt(outLen);

  const blockCount = Math.max(1, Math.ceil(data.length / 128));
  for (let i = 0; i < blockCount; i += 1) {
    const isLast = i === blockCount - 1;
    const block = new Uint8Array(128);
    const start = i * 128;
    const end = Math.min(start + 128, data.length);
    block.set(data.subarray(start, end));
    const counter = BigInt(isLast ? data.length : start + 128);
    compress(h, block, counter, isLast);
  }

  const out = new Uint8Array(outLen);
  for (let i = 0; i < outLen; i += 1) {
    out[i] = Number((h[i >> 3] >> BigInt(8 * (i & 7))) & 0xffn);
  }
  return out;
}

module.exports = { blake2b };
