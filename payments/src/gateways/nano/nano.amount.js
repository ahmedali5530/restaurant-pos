'use strict';

const crypto = require('crypto');

/** 1 XNO = 10^30 raw. All amounts are integer raw strings / BigInt, never floats. */
const RAW_DECIMALS = 30;
const RAW_PER_XNO = 10n ** 30n;

/**
 * Per-intent tail modulus: 10^24 raw = 0.000001 XNO. The requested amount is
 * rounded up to a multiple of this and a random non-zero tail below it is
 * added, so every pending intent asks for a distinct raw amount and a block
 * can be attributed to exactly one intent.
 */
const TAIL_MODULUS = 10n ** 24n;

const DECIMAL_RE = /^(\d+)(?:\.(\d+))?$/;

/**
 * Parses a non-negative decimal string into a BigInt scaled by 10^decimals.
 * Rejects (throws) on more fractional digits than `decimals`, exponents,
 * signs, or anything else that is not a plain decimal.
 */
function parseDecimal(text, decimals) {
  const str = String(text).trim();
  const match = DECIMAL_RE.exec(str);
  if (!match) {
    throw new Error(`Invalid decimal amount: ${text}`);
  }
  const whole = match[1];
  const frac = match[2] || '';
  if (frac.length > decimals) {
    throw new Error(`Too many decimal places (max ${decimals}): ${text}`);
  }
  return BigInt(whole + frac.padEnd(decimals, '0'));
}

/** "1.5" XNO -> "1500000000000000000000000000000" raw. */
function xnoToRaw(xno) {
  return parseDecimal(xno, RAW_DECIMALS).toString();
}

/** "1500000000000000000000000000000" raw -> "1.5" XNO (exact, trailing zeros trimmed). */
function rawToXno(raw) {
  const value = toRawBigInt(raw);
  const whole = value / RAW_PER_XNO;
  const frac = (value % RAW_PER_XNO).toString().padStart(RAW_DECIMALS, '0').replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : whole.toString();
}

/** Accepts a raw integer string or BigInt; rejects anything else. */
function toRawBigInt(raw) {
  if (typeof raw === 'bigint') {
    if (raw < 0n) throw new Error('raw amount must be non-negative');
    return raw;
  }
  const str = String(raw);
  if (!/^\d+$/.test(str)) {
    throw new Error(`Invalid raw amount: ${raw}`);
  }
  return BigInt(str);
}

function ceilDiv(a, b) {
  return (a + b - 1n) / b;
}

/**
 * Converts a POS amount to raw.
 * - currency XNO: amount is already in XNO.
 * - any other currency: the merchant-set price of 1 XNO in that currency is
 *   required (no price feed is consulted). raw = ceil(amount / price * 10^30).
 *
 * `amount` and `xnoPrice` are taken as decimal strings (numbers are converted
 * with String(); exponent notation is rejected rather than guessed).
 */
function amountToRaw({ amount, currency, xnoPrice }) {
  const cur = String(currency || '').toUpperCase();
  if (cur === 'XNO' || cur === 'NANO') {
    const raw = parseDecimal(amount, RAW_DECIMALS);
    if (raw <= 0n) throw new Error('amount must be positive');
    return raw;
  }
  if (xnoPrice === undefined || xnoPrice === null || String(xnoPrice).trim() === '') {
    throw new Error(
      `Nano gateway needs a merchant-set XNO price in ${cur || 'the POS currency'} to convert fiat amounts`
    );
  }
  const SCALE = 12;
  const amountScaled = parseDecimal(amount, SCALE);
  const priceScaled = parseDecimal(xnoPrice, SCALE);
  if (amountScaled <= 0n) throw new Error('amount must be positive');
  if (priceScaled <= 0n) throw new Error('XNO price must be positive');
  return ceilDiv(amountScaled * RAW_PER_XNO, priceScaled);
}

/**
 * Rounds `baseRaw` up to a multiple of TAIL_MODULUS and adds a random tail in
 * [1, TAIL_MODULUS). Returns { expectedRaw, tail } as BigInt.
 */
function withUniqueTail(baseRaw, randomBytes = crypto.randomBytes) {
  const base = ceilDiv(toRawBigInt(baseRaw), TAIL_MODULUS) * TAIL_MODULUS;
  const bytes = randomBytes(16);
  let r = 0n;
  for (const b of bytes) r = (r << 8n) | BigInt(b);
  const tail = (r % (TAIL_MODULUS - 1n)) + 1n;
  return { expectedRaw: base + tail, tail };
}

module.exports = {
  RAW_DECIMALS,
  RAW_PER_XNO,
  TAIL_MODULUS,
  parseDecimal,
  xnoToRaw,
  rawToXno,
  toRawBigInt,
  amountToRaw,
  withUniqueTail,
};
