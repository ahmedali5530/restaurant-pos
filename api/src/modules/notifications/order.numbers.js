'use strict';

/**
 * Mint invoice_number / auto_id from the same gateway counters POS tills use.
 * WhatsApp tickets are created in the API, so they must not invent a parallel
 * max(invoice_number)+1 sequence (that continued the old global 68xxx ids).
 */

const NUMBER_POLICY_KEY = 'number_policy';

const DEFAULT_NUMBER_POLICY = {
  preset: 'date_reset',
  mint: 'gateway',
  reset: 'day',
  scope: 'restaurant',
  startAt: 1,
  pad: 0,
  template: '{seq}',
  prefix: '',
  suffix: '',
  branchCode: '',
};

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  if (first && typeof first === 'object' && first.id) return [first];
  return [];
}

function firstRow(result) {
  return rowsOf(result)[0] || null;
}

function asFiniteInt(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.floor(n) : fallback;
}

function normalizeNumberPolicy(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const reset = ['never', 'day', 'month', 'year'].includes(String(src.reset))
    ? src.reset
    : DEFAULT_NUMBER_POLICY.reset;
  const scope = ['restaurant', 'branch', 'terminal'].includes(String(src.scope))
    ? src.scope
    : DEFAULT_NUMBER_POLICY.scope;
  return {
    ...DEFAULT_NUMBER_POLICY,
    ...src,
    reset,
    scope,
    startAt: Math.max(1, asFiniteInt(src.startAt, DEFAULT_NUMBER_POLICY.startAt)),
    pad: Math.max(0, asFiniteInt(src.pad, 0)),
    template: String(src.template || DEFAULT_NUMBER_POLICY.template),
    prefix: String(src.prefix ?? ''),
    suffix: String(src.suffix ?? ''),
    branchCode: String(src.branchCode ?? '').trim().toUpperCase(),
  };
}

function sanitizeCode(value, fallback) {
  const cleaned = String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  return cleaned || fallback;
}

function calendarDayUtc(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return date.toISOString().slice(0, 10);
}

function counterKeyForPolicy(policy, ctx) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(ctx.day)
    ? ctx.day
    : calendarDayUtc();
  const year = day.slice(0, 4);
  const month = day.slice(0, 7).replace('-', '');

  let resetPart = 'forever';
  if (policy.reset === 'day') resetPart = day.replace(/-/g, '');
  else if (policy.reset === 'month') resetPart = month;
  else if (policy.reset === 'year') resetPart = year;

  const branch = sanitizeCode(ctx.branchCode || policy.branchCode, 'BRANCH');
  if (policy.scope === 'branch') {
    return `invoice_branch_${branch}_${resetPart}`;
  }
  return `invoice_restaurant_${resetPart}`;
}

function padSeq(seq, pad) {
  const n = Math.max(0, Math.floor(Number(seq) || 0));
  const width = Math.max(0, Math.floor(Number(pad) || 0));
  const raw = String(n);
  if (width <= 0) return raw;
  return raw.padStart(width, '0');
}

function formatInvoiceDisplay(policy, ctx) {
  const day = ctx.day && /^\d{4}-\d{2}-\d{2}$/.test(ctx.day)
    ? ctx.day
    : calendarDayUtc();
  const seq = padSeq(ctx.seq, policy.pad);
  return String(policy.template || '{seq}')
    .split('{prefix}').join(policy.prefix || '')
    .split('{suffix}').join(policy.suffix || '')
    .split('{yyyy}').join(day.slice(0, 4))
    .split('{mm}').join(day.slice(5, 7))
    .split('{dd}').join(day.slice(8, 10))
    .split('{branch}').join(sanitizeCode(policy.branchCode, ''))
    .split('{seq}').join(seq);
}

async function loadNumberPolicy(client) {
  try {
    const row = firstRow(await client.query(
      `SELECT values FROM setting WHERE key = $key AND (is_global = true OR is_global = NONE) LIMIT 1`,
      { key: NUMBER_POLICY_KEY },
    ));
    return normalizeNumberPolicy(row && row.values);
  } catch {
    return { ...DEFAULT_NUMBER_POLICY };
  }
}

async function seedDayInvoiceMax(client, day) {
  const startUnix = Math.floor(Date.parse(`${day}T00:00:00.000Z`) / 1000);
  const endUnix = startUnix + 86400;
  try {
    const row = firstRow(await client.query(
      `SELECT math::max(invoice_number) AS max FROM order
       WHERE time::unix(created_at) >= $startUnix
         AND time::unix(created_at) < $endUnix
       GROUP ALL`,
      { startUnix, endUnix },
    ));
    const max = Number(row && row.max);
    return Number.isFinite(max) && max > 0 ? Math.floor(max) : 0;
  } catch {
    return 0;
  }
}

async function seedGlobalInvoiceMax(client) {
  try {
    const row = firstRow(await client.query(
      `SELECT math::max(invoice_number) AS max FROM order GROUP ALL`,
    ));
    const max = Number(row && row.max);
    return Number.isFinite(max) && max > 0 ? Math.floor(max) : 0;
  } catch {
    return 0;
  }
}

async function seedAutoIdMax(client) {
  try {
    const row = firstRow(await client.query(
      `SELECT math::max(auto_id) AS max FROM order GROUP ALL`,
    ));
    const max = Number(row && row.max);
    return Number.isFinite(max) && max > 0 ? Math.floor(max) : 0;
  } catch {
    return 0;
  }
}

async function allocateInvoiceNumber(client, createdAt) {
  const policy = await loadNumberPolicy(client);
  const day = calendarDayUtc(createdAt);
  const counterKey = counterKeyForPolicy(policy, { day, branchCode: policy.branchCode });
  let counter = firstRow(await client.query(
    `SELECT * FROM type::record('sync_number_counter', $key)`,
    { key: counterKey },
  ));
  if (!counter) {
    let seed = Math.max(0, Number(policy.startAt || 1) - 1);
    if (policy.reset === 'day') {
      seed = Math.max(seed, await seedDayInvoiceMax(client, day));
    } else if (policy.reset === 'never' && policy.scope === 'restaurant') {
      seed = Math.max(seed, await seedGlobalInvoiceMax(client));
    }
    await client.query(
      `CREATE type::record('sync_number_counter', $key) SET series = 'invoice', scope_id = $key, value = $seed, updated_at = time::now()`,
      { key: counterKey, seed },
    );
    counter = { value: seed };
  }
  const next = Number(counter.value || 0) + 1;
  await client.query(
    `UPDATE type::record('sync_number_counter', $key) SET value = $next, updated_at = time::now()`,
    { key: counterKey, next },
  );
  return {
    invoiceNumber: next,
    invoiceDisplay: formatInvoiceDisplay(policy, { seq: next, day }),
  };
}

async function allocateAutoId(client) {
  const key = 'auto_id';
  let counter = firstRow(await client.query(
    `SELECT * FROM type::record('sync_number_counter', $key)`,
    { key },
  ));
  const floor = await seedAutoIdMax(client);
  if (!counter) {
    await client.query(
      `CREATE type::record('sync_number_counter', $key) SET series = 'auto_id', scope_id = 'global', value = $seed, updated_at = time::now()`,
      { key, seed: floor },
    );
    counter = { value: floor };
  }
  const next = Math.max(Number(counter.value || 0), floor) + 1;
  await client.query(
    `UPDATE type::record('sync_number_counter', $key) SET value = $next, updated_at = time::now()`,
    { key, next },
  );
  return next;
}

async function allocateOrderNumbers(client, createdAt = new Date()) {
  const invoice = await allocateInvoiceNumber(client, createdAt);
  const autoId = await allocateAutoId(client);
  return {
    invoiceNumber: invoice.invoiceNumber,
    invoiceDisplay: invoice.invoiceDisplay,
    autoId,
  };
}

module.exports = {
  allocateOrderNumbers,
  allocateInvoiceNumber,
  allocateAutoId,
  calendarDayUtc,
  counterKeyForPolicy,
  normalizeNumberPolicy,
};
