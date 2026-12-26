'use strict';

/**
 * WhatsApp dish matching, cart changes, repeat orders, and upsell.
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
  kitchenStagesForDish,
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
      { id: 'modifier:large-size', name: 'Large Size', price: 1799, dishId: 'menu_item:large-size' },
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

const fajitaSicilian = {
  id: 'menu_item:fajita-sicilian',
  name: 'Fajita Sicilian',
  price: 0,
  available: true,
  categories: [{ id: 'category:classic', name: 'Classic Pizzas' }],
  groups: fajitaClassic.groups,
};

const cola = {
  id: 'menu_item:cola',
  name: 'Cola',
  price: 150,
  available: true,
  categories: [{ id: 'category:drinks', name: 'Drinks' }],
  groups: [],
};

const catalog = [fajitaClassic, fajitaPizza, fajitaSicilian, cola, { id: 'menu_item:soup', name: 'Soup', price: 400, available: true, groups: [] }];

function deps(state, extra = {}) {
  return {
    loadConversationState: async () => state,
    saveConversationState: async (_id, next) => { Object.assign(state, next); },
    loadOrderCatalog: async () => catalog,
    loadGuestProfile: async () => extra.profile || { name: 'Ayesha', favorites: ['Cola'], lastOrder: extra.lastOrder || null, address: extra.address || '' },
    placeWhatsappOrder: extra.placeWhatsappOrder || (async () => ({ invoiceNumber: 42, order: { id: 'order:42' } })),
    ensureCustomer: async () => 'customer:1',
    ...extra.deps,
  };
}

test('reads a size word from a natural dish request', () => {
  assert.equal(sizeTokenOf('chicken fajita small please'), 'small');
  assert.equal(sizeTokenOf('small chicken fajita please'), 'small');
  assert.equal(sizeTokenOf('2 x Chicken Fajita Medium'), 'medium');
});

test('matches Chicken Fajita from a please request', () => {
  const matches = matchItems('small chicken fajita please', catalog);
  assert.equal(matches.length, 2);
  assert.equal(matches[0].name, 'Chicken Fajita');
});

test('does not treat leftover extra cheese as a second dish', () => {
  const matches = matchItems('chicken fajita small extra cheese', [...catalog, { id: 'menu_item:cheese', name: 'Cheese', price: 0, available: true, groups: [] }]);
  assert.deepEqual(matches.map((item) => item.name), ['Chicken Fajita', 'Chicken Fajita']);
});

test('asks which fajita when the short name matches more than one dish', () => {
  const matches = matchItems('fajita small', catalog);
  assert.ok(matches.length >= 2);
  assert.ok(matches.some((item) => item.name === 'Chicken Fajita'));
  assert.ok(matches.some((item) => item.name === 'Fajita Sicilian'));
});

test('asks which Chicken Fajita when two catalog dishes share the name', async () => {
  const state = { cart: [], pending: null };
  const reply = await handleOrderMessage(
    { body: 'small chicken fajita please', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(reply.handled, true);
  assert.equal(reply.kind, 'choose_item');
  assert.match(reply.text, /Classic Pizzas/);
  assert.match(reply.text, /Pizza/);
  assert.equal(state.pending.kind, 'choose_item');
});

test('adds the chosen sized dish and offers an upsell', async () => {
  const state = {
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
    deps(state),
  );
  assert.equal(reply.kind, 'upsell');
  assert.match(reply.text, /Chicken Fajita \(Small Size\)/);
  assert.match(reply.text, /Medium Size|Large Size|Cola/);
  assert.equal(state.cart.length, 1);
  assert.equal(state.cart[0].unitPrice, 599);
});

test('can change quantity and remove a cart line', async () => {
  const state = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
    }],
    pending: null,
  };
  const changed = await handleOrderMessage(
    { body: 'change 1 to 3', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(changed.kind, 'modify');
  assert.equal(state.cart[0].quantity, 3);
  const removed = await handleOrderMessage(
    { body: 'remove 1', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(removed.kind, 'modify');
  assert.equal(state.cart.length, 0);
});

test('repeat asks before filling the cart from the last order', async () => {
  const state = { cart: [], pending: null };
  const lastOrder = {
    items: [{
      quantity: 2,
      price: 599,
      item: { id: 'menu_item:fajita-classic', name: 'Chicken Fajita' },
      modifiers: [],
    }],
  };
  const ask = await handleOrderMessage(
    { body: 'REPEAT', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { lastOrder }),
  );
  assert.equal(ask.kind, 'repeat');
  assert.match(ask.text, /Chicken Fajita/);
  const filled = await handleOrderMessage(
    { body: 'YES', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { lastOrder }),
  );
  assert.equal(state.cart.length, 1);
  assert.equal(state.cart[0].quantity, 2);
  assert.match(filled.text, /Cart/);
});

test('confirm asks delivery or takeaway before placing', async () => {
  const state = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
    }],
    pending: null,
  };
  let placed = null;
  const ask = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(ask.kind, 'checkout');
  assert.match(ask.text, /Delivery or Takeaway/);
  const done = await handleOrderMessage(
    { body: 'Takeaway', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      placeWhatsappOrder: async (payload) => {
        placed = payload;
        return { invoiceNumber: 77, order: { id: 'order:77' } };
      },
    }),
  );
  assert.equal(done.kind, 'confirm');
  assert.match(done.text, /Order 77/);
  assert.match(done.text, /waiting for the restaurant to accept/);
  assert.equal(placed.orderTypeName.includes('take'), true);
  assert.equal(placed.autoAccept, false);
  assert.equal(state.cart.length, 0);
});

test('returning customer checkout auto-accepts the order', async () => {
  const state = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
    }],
    pending: null,
  };
  const lastOrder = {
    items: [{
      quantity: 1,
      price: 400,
      item: { id: 'menu_item:soup', name: 'Soup' },
      modifiers: [],
    }],
  };
  let placed = null;
  await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { lastOrder }),
  );
  const done = await handleOrderMessage(
    { body: 'Takeaway', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      lastOrder,
      placeWhatsappOrder: async (payload) => {
        placed = payload;
        return { invoiceNumber: 78, order: { id: 'order:78' } };
      },
    }),
  );
  assert.equal(done.kind, 'confirm');
  assert.match(done.text, /in the kitchen/);
  assert.equal(placed.autoAccept, true);
  assert.equal(placed.conversationId, 'whatsapp_conversation:c1');
});

test('confirm keeps the cart and asks to retry when placing fails', async () => {
  const state = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
    }],
    pending: null,
  };
  await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  const failed = await handleOrderMessage(
    { body: 'Takeaway', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      placeWhatsappOrder: async () => {
        throw new Error('order_item coerce');
      },
    }),
  );
  assert.equal(failed.kind, 'confirm');
  assert.match(failed.text, /could not place/);
  assert.equal(state.cart.length, 1);
  assert.equal(state.pending.kind, 'checkout_ready');
});

test('builds kitchen stages from a dish workflow', () => {
  const stages = kitchenStagesForDish({
    id: 'menu_item:soup',
    workflow: {
      id: 'workflow:w1',
      stages: [
        { id: 'workflow_stage:s1', name: 'Prep', sequence: 1, kitchen: 'kitchen:k1', is_terminal: false },
        { id: 'workflow_stage:s2', name: 'Pass', sequence: 2, kitchen: 'kitchen:k2', is_terminal: true },
      ],
    },
  }, []);
  assert.equal(stages.length, 2);
  assert.equal(stages[0].status, 'pending');
  assert.equal(stages[1].status, 'waiting');
});
