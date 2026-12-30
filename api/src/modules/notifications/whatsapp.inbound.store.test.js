'use strict';

/**
 * Unit tests for the WhatsApp inbound store. Uses an in-memory query stub so
 * adapters later can rely on phone matching, optional customers, and provider
 * message id dedupe without a live SurrealDB.
 *
 *   bun test src/modules/notifications/whatsapp.inbound.store.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeWhatsappPhone,
  phonesMatch,
  previewOf,
  findMessageByProviderId,
  matchCustomerByPhone,
  recordInboundMessage,
  recordOutboundMessage,
  listConversations,
  getConversation,
  listMessages,
  markConversationRead,
  setConversationBlocked,
  setConversationTaken,
} = require('./whatsapp.inbound.store');

function recordId(table, id) {
  return { tb: table, id, toString() { return `${table}:${id}`; } };
}

function createFakeDb(seed = {}) {
  const state = {
    customers: [...(seed.customers || [])],
    conversations: [...(seed.conversations || [])],
    messages: [...(seed.messages || [])],
    nextConversation: 1,
    nextMessage: 1,
  };

  function clone(row) {
    return row ? { ...row } : row;
  }

  return {
    state,
    async query(sql, vars = {}) {
      const text = String(sql).replace(/\s+/g, ' ').trim();

      if (text.startsWith('SELECT id, name, phone FROM customer')) {
        return [state.customers.map(clone)];
      }

      if (text.includes('FROM whatsapp_message WHERE provider_message_id')) {
        const found = state.messages.find((row) => row.provider_message_id === vars.id);
        if (!found) return [[]];
        const conversation = state.conversations.find((row) => String(row.id) === String(found.conversation) || row.id === found.conversation);
        return [[{ ...found, conversation: conversation ? clone(conversation) : found.conversation }]];
      }

      if (text.includes('FROM whatsapp_conversation WHERE phone')) {
        const found = state.conversations.find((row) => row.phone === vars.phone);
        return [found ? [clone(found)] : []];
      }

      if (text.includes("FROM whatsapp_conversation WHERE id = type::record('whatsapp_conversation'")) {
        const found = state.conversations.find((row) => recordRaw(row.id) === vars.raw);
        return [found ? [clone(found)] : []];
      }

      if (text.startsWith('CREATE whatsapp_conversation')) {
        const id = recordId('whatsapp_conversation', `c${state.nextConversation++}`);
        if (state.conversations.some((row) => row.phone === vars.data.phone)) {
          throw new Error('Database index `whatsapp_conversation_phone` already contains the same value');
        }
        const row = { id, ...vars.data };
        state.conversations.push(row);
        return [[clone(row)]];
      }

      if (text.startsWith('UPDATE $id MERGE')) {
        const row = state.conversations.find((item) => item.id === vars.id || String(item.id) === String(vars.id));
        if (!row) return [[]];
        Object.assign(row, vars.data);
        return [[clone(row)]];
      }

      if (text.startsWith('CREATE whatsapp_message')) {
        const providerId = vars.data.provider_message_id;
        if (providerId && state.messages.some((row) => row.provider_message_id === providerId)) {
          throw new Error('Database index `whatsapp_message_provider_id` already contains the same value');
        }
        const id = recordId('whatsapp_message', `m${state.nextMessage++}`);
        const row = { id, ...vars.data };
        state.messages.push(row);
        return [[clone(row)]];
      }

      if (text.includes('FROM whatsapp_conversation ORDER BY last_message_at DESC')) {
        const rows = [...state.conversations]
          .sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at))
          .slice(0, vars.limit)
          .map(clone);
        return [rows];
      }

      if (text.includes('FROM whatsapp_message WHERE conversation')) {
        const rows = state.messages
          .filter((row) => recordRaw(row.conversation) === vars.raw)
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
          .slice(0, vars.limit)
          .map(clone);
        return [rows];
      }

      throw new Error(`Unexpected query: ${text}`);
    },
  };
}

function recordRaw(id) {
  if (id && typeof id === 'object' && id.id != null) return String(id.id);
  const value = String(id || '');
  return value.includes(':') ? value.split(':').slice(1).join(':') : value;
}

test('normalizes WhatsApp phones and matches local customer numbers by suffix', () => {
  assert.equal(normalizeWhatsappPhone('whatsapp:+92 300-1234567'), '923001234567');
  assert.equal(normalizeWhatsappPhone('(0300) 1234567'), '03001234567');
  assert.equal(phonesMatch('923001234567', 3001234567), true);
  assert.equal(phonesMatch('923001234567', '03001234567'), true);
  assert.equal(phonesMatch('923001234567', '923009999999'), false);
});

test('previewOf collapses whitespace and caps length', () => {
  assert.equal(previewOf('  hello   there  '), 'hello there');
  assert.equal(previewOf('x'.repeat(200)).length, 160);
});

test('stores an inbound chat without requiring a customer record', async () => {
  const db = createFakeDb();
  const result = await recordInboundMessage({
    phone: 'whatsapp:+15551212',
    body: 'Hello',
    providerMessageId: 'wamid.1',
    customerName: 'Alex',
  }, db);

  assert.equal(result.duplicate, false);
  assert.equal(result.conversation.phone, '15551212');
  assert.equal(result.conversation.customer_name, 'Alex');
  assert.equal(result.conversation.customer, undefined);
  assert.equal(result.message.direction, 'in');
  assert.equal(result.message.body, 'Hello');
  assert.equal(db.state.conversations.length, 1);
  assert.equal(db.state.messages.length, 1);
});

test('matches an existing customer by normalized phone when possible', async () => {
  const customer = { id: recordId('customer', 'cust1'), name: 'Sara Khan', phone: 3001234567 };
  const db = createFakeDb({ customers: [customer] });
  const matched = await matchCustomerByPhone('+92 300 1234567', db);
  assert.equal(matched.name, 'Sara Khan');

  const result = await recordInboundMessage({
    phone: '923001234567',
    body: 'MENU',
    providerMessageId: 'wamid.2',
  }, db);

  assert.equal(result.conversation.customer_name, 'Sara Khan');
  assert.equal(result.conversation.customer.id, 'cust1');
});

test('deduplicates by provider message id and leaves the thread unchanged', async () => {
  const db = createFakeDb();
  const first = await recordInboundMessage({
    phone: '15550001',
    body: 'first',
    providerMessageId: 'wamid.dup',
  }, db);
  const second = await recordInboundMessage({
    phone: '15550001',
    body: 'second attempt',
    providerMessageId: 'wamid.dup',
  }, db);

  assert.equal(first.duplicate, false);
  assert.equal(second.duplicate, true);
  assert.equal(second.message.body, 'first');
  assert.equal(db.state.messages.length, 1);
  assert.equal(db.state.conversations[0].last_preview, 'first');

  const found = await findMessageByProviderId('wamid.dup', db);
  assert.equal(found.body, 'first');
});

test('records outbound replies on the same conversation', async () => {
  const db = createFakeDb();
  await recordInboundMessage({
    phone: '15550002',
    body: 'HOURS',
    providerMessageId: 'wamid.in',
  }, db);
  const outbound = await recordOutboundMessage({
    phone: '15550002',
    body: 'We are open 9-9',
    providerMessageId: 'wamid.out',
  }, db);

  assert.equal(outbound.duplicate, false);
  assert.equal(outbound.message.direction, 'out');
  assert.equal(db.state.conversations.length, 1);
  assert.equal(db.state.messages.length, 2);
  assert.equal(db.state.conversations[0].last_preview, 'We are open 9-9');

  const listed = await listConversations({ limit: 10 }, db);
  assert.equal(listed.length, 1);
  const conversation = await getConversation(listed[0].id, db);
  const thread = await listMessages(conversation.id, { limit: 10 }, db);
  assert.deepEqual(thread.map((row) => row.direction), ['in', 'out']);
});

test('increments unread on inbound and clears it when marked read', async () => {
  const db = createFakeDb();
  const first = await recordInboundMessage({
    phone: '15550003',
    body: 'Hello',
    providerMessageId: 'wamid.unread.1',
  }, db);
  assert.equal(first.conversation.unread_count, 1);

  const second = await recordInboundMessage({
    phone: '15550003',
    body: 'Still here',
    providerMessageId: 'wamid.unread.2',
  }, db);
  assert.equal(second.conversation.unread_count, 2);

  await recordOutboundMessage({
    phone: '15550003',
    body: 'Thanks',
    providerMessageId: 'wamid.unread.out',
  }, db);
  const afterOut = await getConversation(first.conversation.id, db);
  assert.equal(afterOut.unread_count, 2);

  const read = await markConversationRead(first.conversation.id, db);
  assert.equal(read.unread_count, 0);
});

test('stores block and staff takeover flags', async () => {
  const db = createFakeDb();
  const stored = await recordInboundMessage({
    phone: '15550004',
    body: 'Need help',
    providerMessageId: 'wamid.flags',
  }, db);
  const blocked = await setConversationBlocked(stored.conversation.id, true, db);
  assert.equal(blocked.blocked, true);
  const taken = await setConversationTaken(stored.conversation.id, { taken: true, takenBy: 'Alex' }, db);
  assert.equal(taken.agent_taken, true);
  assert.equal(taken.taken_by, 'Alex');
  const released = await setConversationTaken(stored.conversation.id, { taken: false }, db);
  assert.equal(released.agent_taken, false);
});

test('rejects a missing phone', async () => {
  const db = createFakeDb();
  await assert.rejects(
    () => recordInboundMessage({ body: 'hi', providerMessageId: 'x' }, db),
    /Phone is required/,
  );
});
