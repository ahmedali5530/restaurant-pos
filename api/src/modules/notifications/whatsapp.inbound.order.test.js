'use strict';

/**
 * WhatsApp dish matching, cart replies, and size handling.
 *
 *   bun test src/modules/notifications/whatsapp.inbound.order.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  matchItems,
  sizeTokenOf,
  handleOrderMessage,
} = require('./whatsapp.inbound.order');

const fajitaClassic = {
  id: 'menu_item:fajita-classic',
  name: 'Chicken Fajita',
  price: 0,
  available: true,
  categories: [{ id: 'category:classic', name: 'Classic Pizzas' }],
  groups: [{
    id: 'menu_item_modifier_group:classic-size',
    name: 'Select Pizza Size',
    required_modifiers: 1,
    modifiers: [
      { id: 'modifier:small-size', name: 'Small Size', price: 599, dishId: 'menu_item:small-size' },
      { id: 'modifier:medium-size', name: 'Medium Size', price: 1399, dishId: 'menu_item:medium-size' },
    ],
  }],
};

const fajitaPizza = {
  id: 'menu_item:fajita-pizza',
  name: 'Chicken Fajita',
  price: 0,
  available: true,
  categories: [{ id: 'category:pizza', name: 'Pizza' }],
  groups: [{
    id: 'menu_item_modifier_group:pizza-size',
    name: 'Size – Pizza',
    required_modifiers: 1,
    modifiers: [
      { id: 'modifier:small', name: 'Small', price: 699, dishId: 'menu_item:small' },
      { id: 'modifier:medium', name: 'Medium', price: 1280, dishId: 'menu_item:medium' },
    ],
  }],
};

test('reads a size word from a natural dish request', () => {
  assert.equal(sizeTokenOf('chicken fajita small please'), 'small');
  assert.equal(sizeTokenOf('2 x Chicken Fajita Medium'), 'medium');
});

test('matches Chicken Fajita from a please request', () => {
  const matches = matchItems('chicken fajita small please', [fajitaClassic, fajitaPizza, { id: 'menu_item:soup', name: 'Soup', available: true }]);
  assert.equal(matches.length, 2);
  assert.equal(matches[0].name, 'Chicken Fajita');
});

test('asks which Chicken Fajita when two catalog dishes share the name', async () => {
  const saved = [];
  const reply = await handleOrderMessage(
    { body: 'chicken fajita small please', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    {
      loadConversationState: async () => ({ cart: [], pending: null }),
      saveConversationState: async (_id, state) => { saved.push(state); },
      loadOrderCatalog: async () => [fajitaClassic, fajitaPizza],
    },
  );
  assert.equal(reply.handled, true);
  assert.equal(reply.kind, 'choose_item');
  assert.match(reply.text, /Classic Pizzas/);
  assert.match(reply.text, /Pizza/);
  assert.equal(saved[0].pending.kind, 'choose_item');
});

test('adds the chosen sized dish to the cart', async () => {
  let state = {
    cart: [],
    pending: {
      kind: 'choose_item',
      quantity: 1,
      sizeToken: 'small',
      options: [
        { itemId: 'menu_item:fajita-classic', name: 'Chicken Fajita', categories: fajitaClassic.categories },
        { itemId: 'menu_item:fajita-pizza', name: 'Chicken Fajita', categories: fajitaPizza.categories },
      ],
    },
  };
  const reply = await handleOrderMessage(
    { body: '1', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    {
      loadConversationState: async () => state,
      saveConversationState: async (_id, next) => { state = next; },
      loadOrderCatalog: async () => [fajitaClassic, fajitaPizza],
    },
  );
  assert.equal(reply.kind, 'added');
  assert.match(reply.text, /Chicken Fajita \(Small Size\)/);
  assert.equal(state.cart.length, 1);
  assert.equal(state.cart[0].unitPrice, 599);
});
