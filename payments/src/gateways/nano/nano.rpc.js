'use strict';

const { TAIL_MODULUS, toRawBigInt } = require('./nano.amount');

const DEFAULT_TIMEOUT_MS = 8000;
const HISTORY_COUNT = '100';
const RECEIVABLE_COUNT = '100';

/**
 * Validates the merchant-supplied node RPC URL. Only http(s) is allowed.
 * The URL is chosen by the merchant admin on the payment type; this service
 * never picks a node on its own.
 */
function normalizeNodeUrl(value) {
  const text = String(value || '').trim();
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new Error('Nano node RPC URL is not a valid URL');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Nano node RPC URL must use http or https');
  }
  return url.toString();
}

async function rpcCall(nodeUrl, body, { fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch is not available in this runtime');
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(nodeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) {
      throw new Error(`Nano node HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!json || typeof json !== 'object') {
      throw new Error('Nano node returned a non-object response');
    }
    if (json.error) {
      throw new Error(`Nano node error: ${json.error}`);
    }
    return json;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * A block amount pays an intent when it is at least the expected amount AND
 * carries the intent's unique tail (amount mod TAIL_MODULUS). The tail ties a
 * block to one intent; ">=" tolerates a wallet that rounds up whole units.
 */
function amountPaysIntent(amountRaw, expectedRaw) {
  let amount;
  try {
    amount = toRawBigInt(amountRaw);
  } catch {
    return false;
  }
  const expected = toRawBigInt(expectedRaw);
  return amount >= expected && amount % TAIL_MODULUS === expected % TAIL_MODULUS;
}

/**
 * Normalizes the `blocks` field of an RPC `receivable` response made with
 * `source: "true"`: { hash: { amount, source } }. An empty result is "" on
 * many node versions. Plain { hash: amount } (no source) is accepted too.
 */
function receivableEntries(response) {
  const blocks = response && response.blocks;
  if (!blocks || typeof blocks !== 'object') return [];
  return Object.entries(blocks).map(([hash, value]) => {
    if (value && typeof value === 'object') {
      return { hash, amount: value.amount, source: value.source || null };
    }
    return { hash, amount: value, source: null };
  });
}

/**
 * Pure matcher over node responses. Returns the first matching block or null.
 *
 * - receivable: blocks sent to `address` and not yet received by the merchant
 *   wallet (the RPC is scoped to `address`, confirmed-only).
 * - history: `account_history` of `address`; only `receive` entries count,
 *   the response's `account` must equal `address`, entries explicitly marked
 *   unconfirmed are skipped, and entries older than `notBeforeMs` are skipped.
 */
function findMatchingPayment({ address, expectedRaw, notBeforeMs, receivable, history }) {
  for (const entry of receivableEntries(receivable)) {
    if (amountPaysIntent(entry.amount, expectedRaw)) {
      return { hash: entry.hash, amount: String(entry.amount), source: entry.source, via: 'receivable' };
    }
  }

  if (history && history.account === address && Array.isArray(history.history)) {
    for (const item of history.history) {
      if (!item || item.type !== 'receive') continue;
      if (item.confirmed === false || item.confirmed === 'false') continue;
      if (notBeforeMs && item.local_timestamp) {
        const tsMs = Number(item.local_timestamp) * 1000;
        if (Number.isFinite(tsMs) && tsMs < notBeforeMs) continue;
      }
      if (amountPaysIntent(item.amount, expectedRaw)) {
        return { hash: item.hash, amount: String(item.amount), source: item.account || null, via: 'account_history' };
      }
    }
  }

  return null;
}

/**
 * Asks the merchant's node whether `address` has received a block paying
 * `expectedRaw`. Never throws: node/network errors yield { paid: false, error }.
 */
async function checkNanoPayment({ nodeUrl, address, expectedRaw, notBeforeMs, fetchImpl, timeoutMs }) {
  const opts = { fetchImpl, timeoutMs };
  let receivable = null;
  let history = null;
  const errors = [];

  try {
    receivable = await rpcCall(
      nodeUrl,
      {
        action: 'receivable',
        account: address,
        count: RECEIVABLE_COUNT,
        threshold: toRawBigInt(expectedRaw).toString(),
        source: 'true',
        include_only_confirmed: 'true',
      },
      opts
    );
  } catch (err) {
    errors.push(err.message);
  }

  let match = findMatchingPayment({ address, expectedRaw, notBeforeMs, receivable, history: null });

  if (!match) {
    try {
      history = await rpcCall(
        nodeUrl,
        { action: 'account_history', account: address, count: HISTORY_COUNT },
        opts
      );
    } catch (err) {
      errors.push(err.message);
    }
    match = findMatchingPayment({ address, expectedRaw, notBeforeMs, receivable: null, history });
  }

  if (match) {
    return { paid: true, match, error: null };
  }
  return { paid: false, match: null, error: errors.length ? errors.join('; ') : null };
}

module.exports = {
  normalizeNodeUrl,
  rpcCall,
  amountPaysIntent,
  findMatchingPayment,
  checkNanoPayment,
};
