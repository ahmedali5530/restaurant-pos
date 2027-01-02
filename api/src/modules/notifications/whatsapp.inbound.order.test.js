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
  matchCategoryItems,
  sizeTokenOf,
  handleOrderMessage,
  kitchenStagesForDish,
} = require('./whatsapp.inbound.order');
const { interpretGuestMessage, rewriteFromInterpretation } = require('./whatsapp.interpret');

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

const wings4 = {
  id: 'menu_item:wings-4',
  name: 'Chicken Wings 4PC',
  price: 399,
  available: true,
  categories: [{ id: 'category:starter', name: 'Starter' }],
  groups: [],
};

const wings6 = {
  id: 'menu_item:wings-6',
  name: 'Chicken Wings 6PC',
  price: 499,
  available: true,
  categories: [{ id: 'category:starter', name: 'Starter' }],
  groups: [{
    id: 'menu_item_modifier_group:crust',
    name: 'Size – Crust Pizza',
    required_modifiers: 1,
    modifiers: [
      { id: 'modifier:wing-medium', name: 'Medium', price: 0, dishId: 'menu_item:wing-medium' },
      { id: 'modifier:wing-large', name: 'Large', price: 0, dishId: 'menu_item:wing-large' },
    ],
  }],
};

const palak = { id: 'menu_item:palak', name: 'palak panner', price: 100, available: true, categories: [{ name: 'Punjabi' }], groups: [] };
const dip = {
  id: 'menu_item:dip',
  name: 'Dip Sauce',
  price: 50,
  available: true,
  categories: [{ name: 'Starter' }],
  groups: [{
    id: 'menu_item_modifier_group:dip-size',
    name: 'Size – Special',
    required_modifiers: 1,
    modifiers: [
      { id: 'modifier:dip-medium', name: 'Medium', price: 0 },
      { id: 'modifier:dip-large', name: 'Large', price: 0 },
      { id: 'modifier:dip-family', name: 'Family', price: 0 },
      { id: 'modifier:dip-party', name: 'Party', price: 0 },
    ],
  }],
};
const catalog = [fajitaClassic, fajitaPizza, fajitaSicilian, cola, wings4, wings6, palak, dip, { id: 'menu_item:soup', name: 'Soup', price: 400, available: true, groups: [] }];

const deliveryArea = [{
  type: 'Feature',
  geometry: {
    type: 'Polygon',
    coordinates: [[[74.3, 31.5], [74.4, 31.5], [74.4, 31.6], [74.3, 31.6], [74.3, 31.5]]],
  },
}];

function deps(state, extra = {}) {
  if (!extra.keepChannel && !state.fulfillment) {
    state.fulfillment = { orderType: extra.orderType || 'takeaway', ...(extra.fulfillment || {}) };
  }
  return {
    loadConversationState: async () => state,
    saveConversationState: async (_id, next) => { Object.assign(state, next); },
    loadOrderCatalog: async () => catalog,
    loadGuestProfile: async () => extra.profile || {
      name: 'Ayesha',
      favorites: ['Cola'],
      lastOrder: extra.lastOrder || null,
      address: extra.address || '',
      lat: extra.lat,
      lng: extra.lng,
    },
    placeWhatsappOrder: extra.placeWhatsappOrder || (async () => ({ invoiceNumber: 42, order: { id: 'order:42' } })),
    ensureCustomer: extra.ensureCustomer || (async () => 'customer:1'),
    loadMapAreas: extra.loadMapAreas || (async () => extra.areas || []),
    reverseGeocode: extra.reverseGeocode || (async (lat, lng) => ({ lat, lng, address: extra.geoAddress || `${lat}, ${lng}` })),
    geocodeAddress: extra.geocodeAddress || (async (address) => ({ lat: 31.52, lng: 74.35, address: extra.geoAddress || address })),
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

test('matches a spoken six-piece wing order to the 6PC dish', async () => {
  const matches = matchItems('chicken wings 6pc', catalog);
  assert.deepEqual(matches.map((item) => item.name), ['Chicken Wings 6PC']);
  const state = { cart: [], pending: null };
  const reply = await handleOrderMessage(
    { body: 'Thank you. Can I have chicken wings six piece, please?', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(state.cart[0].name, 'Chicken Wings 6PC');
  assert.match(reply.text, /Chicken Wings 6PC/);
});

test('does not treat a greeting plus a pizza request as a hello only', async () => {
  const state = { cart: [], pending: null };
  const reply = await handleOrderMessage(
    { body: 'Hello, can you have a large pizza, please?', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.notEqual(reply.kind, 'greeting');
  assert.equal(reply.handled, true);
  assert.match(reply.text, /Chicken Fajita|Which dish/);
});

test('shows the menu when a guest asks in mixed Urdu before choosing delivery', async () => {
  const state = { cart: [], pending: { kind: 'choose_channel', deferred: 'MENU' }, fulfillment: {} };
  const menu = await handleOrderMessage(
    { body: '[voice] Hello مجھے اپنا menu share کرو جلدی۔', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(menu.handled, false);
  assert.equal(state.pending.kind, 'choose_channel');

  const delivery = await handleOrderMessage(
    {
      body: 'DELIVERY',
      originalBody: '[voice] میں نے ڈیلیوری کروانی ہے، مینیو دکھاؤ۔',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, { keepChannel: true }),
  );
  assert.equal(state.fulfillment.orderType, 'delivery');
  assert.equal(state.pending.kind, 'choose_address');
  assert.equal(state.pending.deferred, 'MENU');
  assert.match(delivery.text, /address|location|Maps/i);
});

test('adds both dishes from a Roman Urdu home delivery line', async () => {
  const state = {
    cart: [],
    pending: null,
    fulfillment: { orderType: 'delivery', address: 'Saved address', lat: 31.61, lng: 74.28 },
  };
  const reply = await handleOrderMessage(
    {
      body: 'Assalam o alaikum, do plate palak panner aur aik dip sauce, ghar pe delivery',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, { keepChannel: true }),
  );
  assert.match(reply.text, /palak panner/);
  assert.match(reply.text, /Dip Sauce/);
  assert.equal(state.cart.find((line) => line.name === 'palak panner').quantity, 2);
  assert.equal(state.cart.find((line) => line.name === 'Dip Sauce').quantity, 1);
  assert.notEqual(state.pending && state.pending.kind, 'choose_item');
});

test('adds every listed dish when the guest says add all or a similar phrase', async () => {
  for (const body of ['add all', 'add everything', 'sab add karo', 'all of them', 'add them all', 'ye sab daal do', 'سب']) {
    const state = {
      cart: [],
      pending: {
        kind: 'choose_item',
        quantity: 1,
        options: [
          { itemId: 'menu_item:palak', name: 'palak panner' },
          { itemId: 'menu_item:dip', name: 'Dip Sauce' },
        ],
      },
      fulfillment: { orderType: 'delivery', address: 'Saved address' },
    };
    const reply = await handleOrderMessage(
      { body, conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
      deps(state, { keepChannel: true }),
    );
    assert.match(reply.text, /palak panner/);
    assert.match(reply.text, /Dip Sauce/);
    assert.equal(state.cart.some((line) => line.name === 'palak panner'), true);
    assert.equal(state.cart.some((line) => line.name === 'Dip Sauce'), true);
  }
});

test('adds both pending dishes when the guest replies 1, 2', async () => {
  const state = {
    cart: [],
    pending: {
      kind: 'choose_item',
      quantity: 1,
      options: [
        { itemId: 'menu_item:palak', name: 'palak panner' },
        { itemId: 'menu_item:dip', name: 'Dip Sauce' },
      ],
    },
    fulfillment: { orderType: 'delivery', address: 'Saved address' },
  };
  const reply = await handleOrderMessage(
    { body: '1, 2', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.match(reply.text, /palak panner/);
  assert.match(reply.text, /Dip Sauce/);
  assert.equal(state.cart.some((line) => line.name === 'palak panner'), true);
  assert.equal(state.cart.some((line) => line.name === 'Dip Sauce'), true);
});

test('accepts a normalized delivery address and keeps the dish lines', async () => {
  const state = { cart: [], pending: null, fulfillment: {} };
  const reply = await handleOrderMessage(
    {
      body: 'delivery Cavalry Ground Lahore\n1 Chicken Fajita large\n1 Cola',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, {
      keepChannel: true,
      geoAddress: 'Cavalry Ground Lahore',
    }),
  );
  assert.equal(state.fulfillment.orderType, 'delivery');
  assert.equal(state.fulfillment.address, 'Cavalry Ground Lahore');
  assert.match(reply.text, /Chicken Fajita/);
  assert.equal(state.cart.some((line) => line.name === 'Chicken Fajita'), true);
  assert.equal(state.cart.some((line) => line.name === 'Cola'), true);

  const outside = { cart: [], pending: null, fulfillment: {} };
  await handleOrderMessage(
    {
      body: 'delivery Far Away Road\n1 Cola',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(outside, {
      keepChannel: true,
      areas: deliveryArea,
      geoAddress: 'Far Away Road',
      deps: {
        geocodeAddress: async () => ({ lat: 31.1, lng: 74.1, address: 'Far Away Road' }),
      },
    }),
  );
  assert.equal(outside.pending.kind, 'choose_address');
  assert.equal(outside.pending.deferred, '1 Cola');
});

test('understands Urdu hello and delivery requests', async () => {
  const state = { cart: [], pending: null };
  const hello = await handleOrderMessage(
    { body: 'ہیلو', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(hello.kind, 'greeting');
  assert.equal(state.pending.kind, 'choose_channel');

  const delivery = await handleOrderMessage(
    { body: 'کیا حال چال ہے بھائی ۔ ڈیلیوری ہو جائے گی؟', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(delivery.handled, true);
  assert.equal(state.fulfillment.orderType, 'delivery');
});

test('asks Delivery or Takeaway after the greeting and keeps that choice at confirm', async () => {
  const state = { cart: [], pending: null };
  const hello = await handleOrderMessage(
    { body: 'hello', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(hello.kind, 'greeting');
  assert.match(hello.text, /Delivery or Takeaway/);
  assert.equal(state.pending.kind, 'choose_channel');

  const channel = await handleOrderMessage(
    { body: 'Takeaway', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(channel.kind, 'channel');
  assert.equal(state.fulfillment.orderType, 'takeaway');

  await handleOrderMessage(
    { body: 'Soup', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  let placed = null;
  const done = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      keepChannel: true,
      placeWhatsappOrder: async (payload) => {
        placed = payload;
        return { invoiceNumber: 81, order: { id: 'order:81' } };
      },
    }),
  );
  assert.equal(done.kind, 'confirm');
  assert.match(done.text, /Soup/);
  assert.match(done.text, /Total/);
  assert.doesNotMatch(done.text, /CONFIRM|CANCEL/);
  assert.equal(placed.orderTypeName.includes('take'), true);
});

test('asks for the channel before a dish and continues after Takeaway', async () => {
  const state = { cart: [], pending: null };
  const ask = await handleOrderMessage(
    { body: 'chicken wings six piece, please', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(ask.kind, 'channel');
  assert.match(ask.text, /Delivery or Takeaway/);
  const added = await handleOrderMessage(
    { body: 'Takeaway', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(state.cart[0].name, 'Chicken Wings 6PC');
  assert.match(added.text, /Chicken Wings 6PC/);
});

test('lets a guest pick the second pending dish by voice', async () => {
  const state = {
    cart: [],
    pending: {
      kind: 'choose_item',
      quantity: 1,
      options: [
        { itemId: 'menu_item:wings-4', name: 'Chicken Wings 4PC', categories: wings4.categories },
        { itemId: 'menu_item:wings-6', name: 'Chicken Wings 6PC', categories: wings6.categories },
      ],
    },
  };
  const reply = await handleOrderMessage(
    { body: 'Second one.', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(state.cart[0].name, 'Chicken Wings 6PC');
  assert.match(reply.text, /Chicken Wings 6PC/);
  const spoken = {
    cart: [],
    pending: {
      kind: 'choose_item',
      quantity: 1,
      options: [
        { itemId: 'menu_item:wings-4', name: 'Chicken Wings 4PC', categories: wings4.categories },
        { itemId: 'menu_item:wings-6', name: 'Chicken Wings 6PC', categories: wings6.categories },
      ],
    },
  };
  await handleOrderMessage(
    { body: 'The one with six pieces.', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(spoken),
  );
  assert.equal(spoken.cart[0].name, 'Chicken Wings 6PC');
});

test('asks which pizza when the guest only names the category', () => {
  const matches = matchCategoryItems('large pizza please', catalog);
  assert.ok(matches.some((item) => item.name === 'Chicken Fajita'));
  assert.equal(matches.some((item) => item.name === 'Cola'), false);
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

test('accepts a natural yes on an upsell offer', async () => {
  const offer = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
    }],
    pending: {
      kind: 'upsell',
      offer: { kind: 'item', itemId: 'menu_item:cola', text: 'Add Cola for 150? Reply YES or NO.' },
    },
  };
  for (const body of ['yes please add it', 'alright', 'all right']) {
    const state = {
      cart: offer.cart.map((line) => ({ ...line })),
      pending: { ...offer.pending, offer: { ...offer.pending.offer } },
    };
    const reply = await handleOrderMessage(
      { body, conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
      deps(state),
    );
    assert.equal(reply.kind, 'added', body);
    assert.equal(state.cart.length, 2, body);
    assert.equal(state.cart[1].name, 'Cola', body);
    assert.equal(state.pending, null, body);
  }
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

test('confirm reuses the saved takeaway channel and places the order', async () => {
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
  const done = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      placeWhatsappOrder: async (payload) => {
        placed = payload;
        return { invoiceNumber: 77, order: { id: 'order:77' } };
      },
    }),
  );
  assert.equal(done.kind, 'confirm');
  assert.match(done.text, /Order 77/);
  assert.match(done.text, /Soup/);
  assert.match(done.text, /Total/);
  assert.doesNotMatch(done.text, /Reply CONFIRM|or CANCEL/);
  assert.match(done.text, /waiting for the restaurant to accept/);
  assert.equal(placed.orderTypeName.includes('take'), true);
  assert.equal(placed.autoAccept, false);
  assert.equal(state.cart.length, 0);
});

test('confirm still asks delivery or takeaway when the session never chose one', async () => {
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
  const ask = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(ask.kind, 'checkout');
  assert.match(ask.text, /Delivery or Takeaway/);
  assert.match(ask.text, /Soup/);
  assert.doesNotMatch(ask.text, /Reply CONFIRM|or CANCEL/);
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
  const done = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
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
  const failed = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      placeWhatsappOrder: async () => {
        throw new Error('order_item coerce');
      },
    }),
  );
  assert.equal(failed.kind, 'confirm');
  assert.match(failed.text, /could not place/);
  assert.match(failed.text, /Soup/);
  assert.doesNotMatch(failed.text, /Reply CONFIRM|or CANCEL/);
  assert.equal(state.cart.length, 1);
  assert.equal(state.pending.kind, 'checkout_ready');
});

test('refuses a delivery pin outside saved map areas and offers takeaway', async () => {
  const state = { cart: [], pending: { kind: 'choose_address' }, fulfillment: { orderType: 'delivery' } };
  const reply = await handleOrderMessage(
    {
      body: '[location] 24.86, 67.00',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
      location: { lat: 24.86, lng: 67.00 },
    },
    deps(state, { keepChannel: true, areas: deliveryArea, geoAddress: 'Karachi' }),
  );
  assert.equal(reply.kind, 'address');
  assert.match(reply.text, /outside our delivery area/);
  assert.match(reply.text, /Takeaway/);
  assert.equal(state.fulfillment.address, undefined);
});

test('accepts a maps link inside the delivery area and stores the drop', async () => {
  const state = { cart: [], pending: { kind: 'choose_address' }, fulfillment: { orderType: 'delivery' } };
  const reply = await handleOrderMessage(
    {
      body: 'https://maps.google.com/?q=31.52,74.35',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, { keepChannel: true, areas: deliveryArea, geoAddress: 'Gulberg, Lahore' }),
  );
  assert.equal(reply.kind, 'address');
  assert.match(reply.text, /Gulberg, Lahore/);
  assert.equal(state.fulfillment.lat, 31.52);
  assert.equal(state.fulfillment.lng, 74.35);
  let placed = null;
  let customer = null;
  await handleOrderMessage(
    { body: 'Soup', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true, areas: deliveryArea }),
  );
  await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      keepChannel: true,
      ensureCustomer: async (payload) => {
        customer = payload;
        return 'customer:1';
      },
      placeWhatsappOrder: async (payload) => {
        placed = payload;
        return { invoiceNumber: 90, order: { id: 'order:90' } };
      },
    }),
  );
  assert.equal(placed.lat, 31.52);
  assert.equal(placed.lng, 74.35);
  assert.equal(placed.address, 'Gulberg, Lahore');
  assert.equal(customer.lat, 31.52);
  assert.equal(customer.lng, 74.35);
});

test('asks which pizza instead of adding Margherita for a generic large pizza', async () => {
  const state = { cart: [], pending: null, fulfillment: { orderType: 'takeaway' } };
  const pizzas = [
    { id: 'menu_item:margherita', name: 'Margherita Cheese', price: 1899, available: true, categories: [{ name: 'Pizza' }], groups: [] },
    { id: 'menu_item:fajita-pizza', name: 'Chicken Fajita', price: 1799, available: true, categories: [{ name: 'Pizza' }], groups: [] },
    { id: 'menu_item:supreme', name: 'Supreme Pizza', price: 1999, available: true, categories: [{ name: 'Pizza' }], groups: [] },
  ];
  const reply = await handleOrderMessage(
    { body: '1 pizza large', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { deps: { loadOrderCatalog: async () => pizzas } }),
  );
  assert.equal(reply.kind, 'choose_item');
  assert.match(reply.text, /Margherita Cheese/);
  assert.match(reply.text, /Chicken Fajita/);
  assert.match(reply.text, /Supreme Pizza/);
  assert.equal(state.cart.length, 0);
});

test('asks for the payment type and adds that payment tax to the total', async () => {
  const state = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
      taxMode: 'exclusive',
    }],
    pending: null,
  };
  const checkout = {
    enableDelivery: true,
    deliveryCharges: 99,
    minimumOrder: 0,
    deliveryTime: 45,
    timing: [],
    paymentTypes: [
      { id: 'payment_type:cash', name: 'Cash', type: 'Cash', tax: { id: 'tax:gst', name: 'GST', rate: 16 } },
      { id: 'payment_type:card', name: 'Card', type: 'Card', tax: { id: 'tax:card', name: 'GST', rate: 8 } },
    ],
    taxByItem: null,
  };
  await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { deps: { loadCheckoutContext: async () => checkout } }),
  );
  const ask = await handleOrderMessage(
    { body: 'CONFIRM', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { deps: { loadCheckoutContext: async () => checkout } }),
  );
  assert.match(ask.text, /How will you pay/);
  assert.match(ask.text, /Cash/);
  let placed = null;
  const done = await handleOrderMessage(
    { body: 'Cash', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, {
      deps: { loadCheckoutContext: async () => checkout },
      placeWhatsappOrder: async (payload) => {
        placed = payload;
        return { invoiceNumber: 91, order: { id: 'order:91' } };
      },
    }),
  );
  assert.equal(done.kind, 'confirm');
  assert.match(done.text, /GST 16%/);
  assert.match(done.text, /Total — 464/);
  assert.equal(placed.paymentTax.rate, 16);
});

test('checks delivery availability on the first reply and before more items', async () => {
  const closed = {
    enableDelivery: false,
    deliveryCharges: 99,
    minimumOrder: 0,
    deliveryTime: 45,
    timing: [],
    paymentTypes: [],
    taxByItem: null,
  };
  const fresh = { cart: [], pending: null };
  const hello = await handleOrderMessage(
    { body: 'hello', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(fresh, { keepChannel: true, deps: { loadCheckoutContext: async () => closed } }),
  );
  assert.match(hello.text, /Delivery is turned off/);
  assert.match(hello.text, /Takeaway/);

  const state = {
    cart: [{ itemId: 'menu_item:soup', name: 'Soup', quantity: 1, unitPrice: 400, sizeName: '', modifiers: [] }],
    pending: null,
    fulfillment: { orderType: 'delivery', address: 'Kamran Baradari Road' },
  };
  const blocked = await handleOrderMessage(
    { body: 'Soup', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true, deps: { loadCheckoutContext: async () => closed } }),
  );
  assert.match(blocked.text, /Delivery is turned off/);
  assert.equal(state.cart.length, 1);
});

test('adds a misspelled chicken burger with notes, then asks which fries', async () => {
  const items = [
    { id: 'menu_item:chicken', name: 'Chicken Burger', price: 500, available: true, groups: [] },
    { id: 'menu_item:beef', name: 'Beef Burger', price: 700, available: true, groups: [] },
    { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true, groups: [] },
    { id: 'menu_item:fries-r', name: 'Fries Regular', price: 180, available: true, groups: [] },
    { id: 'menu_item:cheese', name: 'Cheese', price: 0, available: true, categories: [], groups: [] },
  ];
  const state = { cart: [], pending: null, fulfillment: { orderType: 'takeaway' } };
  const interpreted = await interpretGuestMessage(
    { body: '1 chicken burget, no mayo, extra cheese. oh and fries', items },
    { interpretGuestOrder: async () => null },
  );
  const reply = await handleOrderMessage(
    {
      body: rewriteFromInterpretation(interpreted),
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, { keepChannel: true, deps: { loadOrderCatalog: async () => items } }),
  );
  const burger = state.cart.find((line) => line.name === 'Chicken Burger');
  assert.ok(burger);
  assert.match(String(burger.comments || ''), /no mayo/i);
  assert.match(String(burger.comments || ''), /extra cheese/i);
  assert.equal(state.pending.kind, 'choose_item');
  assert.match(reply.text, /Chicken Burger/);
  assert.match(reply.text, /Fries Large/);
  assert.match(reply.text, /Fries Regular/);
  assert.equal(state.cart.some((line) => line.name === 'Cheese'), false);
  assert.doesNotMatch(reply.text, /could not find/i);
});

test('keeps dish comments and accepts a later no onion note', async () => {
  const items = [
    { id: 'menu_item:chicken', name: 'Chicken Burger', price: 500, available: true, groups: [] },
  ];
  const state = { cart: [], pending: null, fulfillment: { orderType: 'takeaway' } };
  const added = await handleOrderMessage(
    {
      body: '1 chicken burger, no mayo, extra cheese',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, { keepChannel: true, deps: { loadOrderCatalog: async () => items } }),
  );
  assert.match(added.text, /Chicken Burger \(No mayo, extra cheese\)/);
  assert.match(String(state.cart[0].comments || ''), /No mayo/);
  assert.match(String(state.cart[0].comments || ''), /extra cheese/);

  const noted = await handleOrderMessage(
    {
      body: 'no onion',
      conversation: { id: 'whatsapp_conversation:c1' },
      phone: '15551212',
    },
    deps(state, { keepChannel: true, deps: { loadOrderCatalog: async () => items } }),
  );
  assert.equal(noted.kind, 'comment');
  assert.match(String(state.cart[0].comments || ''), /No onion/);
  assert.match(noted.text, /Noted on Chicken Burger/);
});

test('does not treat no mayo as an upsell decline', async () => {
  const state = {
    cart: [{
      itemId: 'menu_item:soup',
      name: 'Soup',
      quantity: 1,
      unitPrice: 400,
      sizeName: '',
      modifiers: [],
      comments: '',
    }],
    pending: {
      kind: 'upsell',
      offer: { kind: 'item', itemId: 'menu_item:cola', text: 'Add Cola for 150? Reply YES or NO.' },
    },
    fulfillment: { orderType: 'takeaway' },
  };
  const reply = await handleOrderMessage(
    { body: 'no mayo', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { keepChannel: true }),
  );
  assert.equal(reply.kind, 'comment');
  assert.match(String(state.cart[0].comments || ''), /No mayo/);
  assert.equal(state.pending.kind, 'upsell');
  assert.doesNotMatch(reply.text, /No problem/);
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
