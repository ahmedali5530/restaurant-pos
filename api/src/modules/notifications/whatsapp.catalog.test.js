'use strict';

/**
 * Delivery-menu flatten, price override, and catalog fallback.
 *
 *   bun test src/modules/notifications/whatsapp.catalog.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  flattenDeliveryMenu,
  formatMenuLine,
  loadWhatsappCatalog,
} = require('./whatsapp.catalog');

test('flattens a fetched delivery menu and applies menu prices', () => {
  const items = flattenDeliveryMenu([{
    key: 'delivery_menu',
    values: {
      id: 'menu:delivery',
      items: [
        {
          id: 'menu_menu_item:1',
          price: 12,
          active: true,
          menu_item: {
            id: 'menu_item:soup',
            name: 'Soup',
            price: 9,
            available: true,
            description: 'Tomato broth',
            allergens: ['dairy'],
            categories: [{ id: 'category:starters', name: 'Starters' }],
          },
        },
        {
          id: 'menu_menu_item:2',
          price: 4,
          active: false,
          menu_item: { id: 'menu_item:tea', name: 'Tea', price: 4, available: true },
        },
        {
          id: 'menu_menu_item:3',
          menu_item: { id: 'menu_item:pie', name: 'Pie', price: 8, available: false },
        },
      ],
    },
  }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].name, 'Soup');
  assert.equal(items[0].price, 12);
  assert.equal(items[0].description, 'Tomato broth');
  assert.deepEqual(items[0].allergens, ['dairy']);
  assert.equal(items[0].allergensTagged, true);
});

test('marks delivery dishes without an allergen list as untagged', () => {
  const items = flattenDeliveryMenu([{
    key: 'delivery_menu',
    values: {
      items: [{
        menu_item: { id: 'menu_item:tea', name: 'Tea', price: 4, available: true },
      }],
    },
  }]);
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].allergens, []);
  assert.equal(items[0].allergensTagged, false);
});

test('returns an empty list when the delivery menu is unset', () => {
  assert.deepEqual(flattenDeliveryMenu([]), []);
  assert.deepEqual(flattenDeliveryMenu([{ key: 'delivery_menu', values: null }]), []);
});

test('formats a menu line with description and allergens', () => {
  assert.equal(
    formatMenuLine({ name: 'Soup', price: 5, description: 'Tomato broth', allergens: ['dairy', 'gluten'] }),
    'Soup — 5\n  Tomato broth · Allergens: dairy, gluten',
  );
});

test('reads a nested Surreal RETURN payload for the delivery menu', async () => {
  const client = {
    query: async (sql) => {
      if (String(sql).includes('delivery_menu')) {
        return [[{
          id: 'setting:delivery',
          key: 'delivery_menu',
          values: {
            items: [{
              price: 11,
              active: true,
              menu_item: {
                id: 'menu_item:soup',
                name: 'Soup',
                price: 9,
                available: true,
                description: 'Tomato broth',
                allergens: ['dairy'],
              },
            }],
          },
        }]];
      }
      throw new Error(`unexpected query ${sql}`);
    },
  };
  const catalog = await loadWhatsappCatalog(client);
  assert.equal(catalog.source, 'delivery_menu');
  assert.equal(catalog.items[0].name, 'Soup');
  assert.equal(catalog.items[0].price, 11);
});

test('falls back to the full catalog when delivery_menu is unset', async () => {
  const client = {
    query: async (sql) => {
      if (String(sql).includes('delivery_menu')) return [];
      if (String(sql).includes('FROM category')) return [[{ id: 'category:1', name: 'Mains' }]];
      return [[{ id: 'menu_item:1', name: 'Soup', price: 5, available: true }]];
    },
  };
  const catalog = await loadWhatsappCatalog(client);
  assert.equal(catalog.source, 'catalog');
  assert.equal(catalog.items[0].name, 'Soup');
});
