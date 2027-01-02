'use strict';

/**
 * Best-seller ranking from paid-order counts.
 *
 *   bun test src/modules/notifications/whatsapp.bestsellers.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  recommendIntentOf,
  rankBestsellers,
  featuredDishes,
  formatBestsellerReply,
  loadBestsellerReply,
} = require('./whatsapp.bestsellers');

test('matches recommend and best-seller phrases', () => {
  assert.equal(recommendIntentOf('best sellers'), true);
  assert.equal(recommendIntentOf('What do you recommend?'), true);
  assert.equal(recommendIntentOf('what is popular'), true);
  assert.equal(recommendIntentOf('MENU'), false);
  assert.equal(recommendIntentOf('chicken fajita'), false);
  assert.equal(recommendIntentOf('What do you recommend for a spicy meal and no gluten please'), false);
  assert.equal(recommendIntentOf('can you recommend something savory but less spicy and gluten free?'), false);
});

test('ranks catalog dishes by paid quantity', () => {
  const ranked = rankBestsellers({
    catalogItems: [
      { id: 'menu_item:soup', name: 'Soup', price: 5 },
      { id: 'menu_item:tea', name: 'Tea', price: 2 },
      { id: 'menu_item:pie', name: 'Pie', price: 8 },
    ],
    sales: [
      { item: 'menu_item:tea', qty: 4 },
      { item: 'menu_item:soup', qty: 11 },
      { item: 'menu_item:offmenu', qty: 99 },
    ],
  });
  assert.deepEqual(ranked.map((item) => item.name), ['Soup', 'Tea']);
});

test('falls back to featured dishes when there is no sales history', async () => {
  const reply = await loadBestsellerReply({}, {
    loadWhatsappCatalog: async () => ({
      items: [
        { id: 'menu_item:b', name: 'Burger', price: 9, priority: 2 },
        { id: 'menu_item:a', name: 'Soup', price: 5, priority: 1, description: 'Hot' },
      ],
    }),
    loadPaidSales: async () => [],
  });
  assert.equal(reply.featured, true);
  assert.equal(reply.items[0].name, 'Soup');
  assert.match(reply.text, /featured dishes/);
  assert.match(reply.text, /Reply with a dish name to order/);
});

test('formats ranked best sellers with extras', () => {
  const text = formatBestsellerReply([
    { name: 'Soup', price: 5, description: 'Tomato', allergens: ['dairy'] },
  ]);
  assert.match(text, /^Best sellers:/);
  assert.match(text, /Soup — 5 — Tomato · Allergens: dairy/);
});

test('featured dishes keep menu priority order', () => {
  const featured = featuredDishes([
    { name: 'Late', priority: 9 },
    { name: 'First', priority: 1 },
  ]);
  assert.equal(featured[0].name, 'First');
});
