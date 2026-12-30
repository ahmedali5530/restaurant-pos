'use strict';

/**
 * WhatsApp POINTS and RESERVE pending flow.
 *
 *   bun test src/modules/notifications/whatsapp.inbound.loyalty.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';
process.env.APP_TIMEZONE = 'Asia/Karachi';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  loyaltyCommandOf,
  parseReservationWhen,
  formatReservationWhen,
  handleLoyaltyMessage,
} = require('./whatsapp.inbound.loyalty');

function deps(state, extra = {}) {
  return {
    loadConversationState: async () => state,
    saveConversationState: async (_id, next) => { Object.assign(state, next); },
    loadLoyaltyCustomer: extra.loadLoyaltyCustomer || (async () => extra.customer || null),
    createWhatsappReservation: extra.createWhatsappReservation || (async (row) => {
      extra.created = extra.created || [];
      extra.created.push(row);
      return { id: 'reservation:1', ...row };
    }),
    timezone: 'Asia/Karachi',
  };
}

test('POINTS and RESERVE tokens stay whole-message', () => {
  assert.equal(loyaltyCommandOf(' POINTS! '), 'points');
  assert.equal(loyaltyCommandOf('/reserve'), 'reserve');
  assert.equal(loyaltyCommandOf('RESERVATION'), 'reserve');
  assert.equal(loyaltyCommandOf('points please'), '');
});

test('parses restaurant-local reservation times', () => {
  const iso = parseReservationWhen('2026-12-31 19:00', 'Asia/Karachi');
  assert.equal(iso, '2026-12-31T14:00:00.000Z');
  assert.equal(formatReservationWhen(iso, 'Asia/Karachi'), '2026-12-31 19:00');
});

test('POINTS returns the linked loyalty balance', async () => {
  const state = { cart: [{ name: 'Cola' }], pending: { kind: 'checkout_ready' } };
  const reply = await handleLoyaltyMessage(
    { body: 'POINTS', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, { customer: { name: 'Ayesha', card_number: 'LC1001', points: 42 } }),
  );
  assert.equal(reply.handled, true);
  assert.match(reply.text, /Ayesha/);
  assert.match(reply.text, /LC1001/);
  assert.match(reply.text, /42/);
  assert.equal(state.pending.kind, 'checkout_ready');
  assert.equal(state.cart.length, 1);
});

test('POINTS says when no loyalty account is linked', async () => {
  const reply = await handleLoyaltyMessage(
    { body: 'points', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps({ cart: [], pending: null }, { customer: null }),
  );
  assert.match(reply.text, /No loyalty account/);
});

test('RESERVE creates a pending booking after YES', async () => {
  const state = { cart: [{ name: 'Soup' }], pending: null };
  const extra = { customer: { id: 'customer:1', name: 'Ayesha' }, created: [] };
  const start = await handleLoyaltyMessage(
    { body: 'RESERVE', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, extra),
  );
  assert.match(start.text, /How many guests/);
  assert.equal(state.pending.kind, 'reserve_party');

  await handleLoyaltyMessage(
    { body: '4', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, extra),
  );
  assert.equal(state.pending.kind, 'reserve_when');

  const named = await handleLoyaltyMessage(
    { body: '2026-12-31 19:00', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, extra),
  );
  assert.equal(state.pending.kind, 'reserve_confirm');
  assert.match(named.text, /Ayesha/);

  const done = await handleLoyaltyMessage(
    { body: 'YES', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state, extra),
  );
  assert.match(done.text, /pending staff confirmation/);
  assert.equal(state.pending, null);
  assert.equal(state.cart.length, 1);
  assert.equal(extra.created.length, 1);
  assert.equal(extra.created[0].party_size, 4);
  assert.equal(extra.created[0].name, 'Ayesha');
});

test('CANCEL during RESERVE keeps an unrelated food cart', async () => {
  const state = { cart: [{ name: 'Cola' }], pending: { kind: 'reserve_when', party_size: 2 } };
  const reply = await handleLoyaltyMessage(
    { body: 'CANCEL', conversation: { id: 'whatsapp_conversation:c1' }, phone: '15551212' },
    deps(state),
  );
  assert.equal(reply.kind, 'reserve_cancel');
  assert.equal(state.pending, null);
  assert.equal(state.cart[0].name, 'Cola');
});
