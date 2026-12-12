'use strict';

const { TAIL_MODULUS, toRawBigInt } = require('./nano.amount');

const DEFAULT_TIMEOUT_MS = 8000;
const HISTORY_COUNT = '100';
const RECEIVABLE_COUNT = '100';

function ipv4FromHextets(hi, lo) {
  return [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff].join('.');
}

/**
 * Expands an IPv6 literal (no zone id, no dotted IPv4 tail) into 8 hextet
 * numbers, or null if the form is invalid.
 */
function expandIpv6(host) {
  if (!host || host.includes('.') || host.includes('%')) return null;
  const sides = host.split('::');
  if (sides.length > 2) return null;
  const parseSide = (side) => {
    if (!side) return [];
    return side.split(':').map((h) => {
      if (!/^[0-9a-f]{1,4}$/.test(h)) return NaN;
      return parseInt(h, 16);
    });
  };
  if (sides.length === 1) {
    const parts = parseSide(sides[0]);
    if (parts.length !== 8 || parts.some((n) => !Number.isInteger(n))) return null;
    return parts;
  }
  const left = parseSide(sides[0]);
  const right = parseSide(sides[1]);
  if (left.some((n) => !Number.isInteger(n)) || right.some((n) => !Number.isInteger(n))) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 0) return null;
  return [...left, ...Array(missing).fill(0), ...right];
}

/**
 * IPv4 address carried inside an IPv6 literal, as a dotted quad, or null.
 * Covers:
 * - IPv4-mapped (::ffff:a.b.c.d / ::ffff:7f00:1 / ::ffff:0:7f00:1)
 * - IPv4-compatible (::a.b.c.d / ::7f)
 * - NAT64 well-known prefix (64:ff9b::…)
 * - 6to4 (2002:aabb:ccdd::…)
 * WHATWG URL parsing rewrites dotted tails to hex, so both forms are read.
 */
function embeddedIPv4(host) {
  const dotted = /^(?:::ffff:|::|64:ff9b::)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(host);
  if (dotted) return dotted[1];

  const parts = expandIpv6(host);
  if (!parts) return null;

  // 6to4 2002::/16 embeds IPv4 in hextets 1 and 2.
  if (parts[0] === 0x2002) {
    return ipv4FromHextets(parts[1], parts[2]);
  }

  // IPv4-mapped ::ffff:0:0/96
  if (
    parts[0] === 0 && parts[1] === 0 && parts[2] === 0 && parts[3] === 0
    && parts[4] === 0 && parts[5] === 0xffff
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }

  // Occasional ::ffff:0:a.b.c.d spelling (hextet 4 = ffff, 5 = 0).
  if (
    parts[0] === 0 && parts[1] === 0 && parts[2] === 0 && parts[3] === 0
    && parts[4] === 0xffff && parts[5] === 0
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }

  // NAT64 64:ff9b::/96
  if (
    parts[0] === 0x64 && parts[1] === 0xff9b
    && parts[2] === 0 && parts[3] === 0 && parts[4] === 0 && parts[5] === 0
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }

  // Deprecated IPv4-compatible ::/96 (includes one-hextet forms like ::7f).
  if (
    parts[0] === 0 && parts[1] === 0 && parts[2] === 0 && parts[3] === 0
    && parts[4] === 0 && parts[5] === 0
    && (parts[6] !== 0 || parts[7] !== 0)
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }

  return null;
}

/**
 * True when the hostname is loopback, link-local, private, or otherwise unsafe
 * for the payments service to call (SSRF).
 */
function isBlockedHostname(hostname) {
  const host = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    // `localhost.` and `metadata.google.internal.` resolve like the names
    // without the root dot.
    .replace(/\.+$/, '');

  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === 'metadata' || host === 'metadata.google.internal' || host.endsWith('.internal')) {
    return true;
  }
  if (host === 'local' || host.endsWith('.local') || /\.localdomain[46]?$/.test(host)) return true;

  // IPv4 literal
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split('.').map((p) => Number(p));
    if (parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }

  // IPv6 literal (coarse: loopback, ULA, link-local, and embedded IPv4)
  if (host.includes(':')) {
    const v4 = embeddedIPv4(host);
    if (v4) return isBlockedHostname(v4);
    if (host === '::1' || host === '::' || host === '0:0:0:0:0:0:0:1') return true;
    if (host.startsWith('fc') || host.startsWith('fd')) return true; // ULA
    if (host.startsWith('fe8') || host.startsWith('fe9') || host.startsWith('fea') || host.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    return false;
  }

  // A single-label name never comes from public DNS; it resolves through a
  // hosts file (Docker's ip6-localhost/ip6-loopback -> ::1, RHEL's
  // localhost4/localhost6), a search domain or a container network
  // (docker-compose service names).
  if (!host.includes('.')) return true;

  return false;
}

/**
 * Validates the merchant-supplied node RPC URL.
 * Only https is allowed, and private / loopback / link-local hosts are rejected
 * so verify polling cannot be pointed at internal network targets.
 */
function normalizeNodeUrl(value) {
  const text = String(value || '').trim();
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new Error('Nano node RPC URL is not a valid URL');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Nano node RPC URL must use https');
  }
  if (url.username || url.password) {
    throw new Error('Nano node RPC URL must not include credentials');
  }
  if (isBlockedHostname(url.hostname)) {
    throw new Error('Nano node RPC URL must not target a private or local host');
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
      // Refuse redirects so a public URL cannot bounce into a private target.
      redirect: 'error',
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
 *   unconfirmed are skipped, and entries older than `notBeforeMs` (or missing
 *   a timestamp when notBeforeMs is set) are skipped.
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
      if (notBeforeMs) {
        if (!item.local_timestamp) continue;
        const tsMs = Number(item.local_timestamp) * 1000;
        if (!Number.isFinite(tsMs) || tsMs < notBeforeMs) continue;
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
  isBlockedHostname,
  rpcCall,
  amountPaysIntent,
  findMatchingPayment,
  checkNanoPayment,
};
