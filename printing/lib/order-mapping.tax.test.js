'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getOrderTotals, mapOrderToFinal } = require('./order-mapping');

// Burger 10.00 + Cheese 2.00, qty 2, menu tax 10%.
// POS (src/lib/cart.ts getOrderItemTaxableUnitBase) taxes the unit base
// dish + modifiers: (10 + 2) * 2 * 10% = 2.40.
const orderWithModifier = {
  invoice_number: 1001,
  created_at: '2026-08-29T12:00:00Z',
  tax_amount: 2.4,
  items: [
    {
      quantity: 2,
      price: 10,
      tax_mode: 'inclusive',
      taxes: [{ name: 'VAT', rate: 10 }],
      item: { name: 'Burger' },
      modifiers: [
        {
          name: 'Extras',
          selectedModifiers: [
            { dish: { name: 'Cheese' }, price: 2, quantity: 1, selectedGroups: [] },
          ],
        },
      ],
    },
  ],
};

test('getOrderTotals taxes modifier prices together with the dish', () => {
  const tot = getOrderTotals(orderWithModifier);
  assert.equal(tot.itemsTotal, 24);
  assert.equal(Math.round(tot.tax * 100) / 100, 2.4);
  assert.equal(Math.round(tot.total * 100) / 100, 26.4);
});

test('final bill prints the same tax as the POS for a line with modifiers', () => {
  const bill = mapOrderToFinal(orderWithModifier);
  assert.equal(Math.round(bill.tax * 100) / 100, 2.4);
  assert.equal(Math.round(bill.total * 100) / 100, 26.4);
});

test('getOrderTotals without modifiers is unchanged', () => {
  const tot = getOrderTotals({
    items: [{ quantity: 3, price: 10, taxes: [{ name: 'VAT', rate: 10 }], item: { name: 'Tea' } }],
  });
  assert.equal(Math.round(tot.tax * 100) / 100, 3);
  assert.equal(Math.round(tot.total * 100) / 100, 33);
});
