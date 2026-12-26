'use strict';

/**
 * WhatsApp / remote tickets mint invoices from the gateway daily counter.
 *
 *   bun test src/modules/notifications/order.numbers.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { allocateOrderNumbers, counterKeyForPolicy, normalizeNumberPolicy } = require('./order.numbers');

function memoryClient(seed = {}) {
  const counters = { ...(seed.counters || {}) };
  const orders = seed.orders || [];
  const policy = seed.policy || {
    reset: 'day',
    scope: 'restaurant',
    startAt: 1,
    template: '{seq}',
  };
  return {
    counters,
    async query(sql, params = {}) {
      const text = String(sql);
      if (text.includes('FROM setting')) {
        return [[{ values: policy }]];
      }
      if (text.includes('math::max(invoice_number)')) {
        const start = Number(params.startUnix);
        const end = Number(params.endUnix);
        const inDay = orders.filter((row) => {
          if (!Number.isFinite(start)) return true;
          const unix = Math.floor(new Date(row.created_at).getTime() / 1000);
          return unix >= start && unix < end;
        });
        const max = inDay.reduce((prev, row) => Math.max(prev, Number(row.invoice_number) || 0), 0);
        return [[{ max }]];
      }
      if (text.includes('math::max(auto_id)')) {
        const max = orders.reduce((prev, row) => Math.max(prev, Number(row.auto_id) || 0), 0);
        return [[{ max }]];
      }
      if (text.startsWith('SELECT * FROM type::record')) {
        const row = counters[params.key];
        return [row ? [row] : []];
      }
      if (text.startsWith('CREATE type::record')) {
        counters[params.key] = { value: params.seed };
        return [[{ id: params.key, value: params.seed }]];
      }
      if (text.startsWith('UPDATE type::record')) {
        counters[params.key] = { ...(counters[params.key] || {}), value: params.next };
        return [[{ id: params.key, value: params.next }]];
      }
      throw new Error(`unexpected query: ${text}`);
    },
  };
}

test('daily restaurant invoices start at 1 instead of the old global max', async () => {
  const client = memoryClient({
    orders: [
      { invoice_number: 68023, auto_id: 2826, created_at: '2026-09-19T18:43:45.894Z' },
    ],
    counters: {
      auto_id: { value: 6269 },
    },
  });
  const minted = await allocateOrderNumbers(client, '2026-12-26T07:00:00.000Z');
  assert.equal(minted.invoiceNumber, 1);
  assert.equal(minted.invoiceDisplay, '1');
  assert.equal(minted.autoId, 6270);
  assert.equal(client.counters.invoice_restaurant_20261226.value, 1);
});

test('auto_id never reuses a WhatsApp id minted ahead of the lagged counter', async () => {
  const client = memoryClient({
    orders: [
      { invoice_number: 3, auto_id: 6273, created_at: '2026-12-25T17:27:00.939Z' },
    ],
    counters: {
      auto_id: { value: 6269 },
      invoice_restaurant_20261226: { value: 0 },
    },
  });
  const minted = await allocateOrderNumbers(client, '2026-12-26T08:00:00.000Z');
  assert.equal(minted.autoId, 6274);
  assert.equal(minted.invoiceNumber, 1);
});

test('counter key follows the restaurant daily policy', () => {
  const policy = normalizeNumberPolicy({ reset: 'day', scope: 'restaurant' });
  assert.equal(
    counterKeyForPolicy(policy, { day: '2026-12-26' }),
    'invoice_restaurant_20261226',
  );
});
