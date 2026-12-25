'use strict';

/**
 * WhatsApp chat id resolution for phone numbers and privacy LIDs.
 *
 *   bun test src/chat-id.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveChatId } = require('./chat-id');

test('uses the registered WhatsApp id when the number exists', async () => {
  const chatId = await resolveChatId('923001234567', {
    getNumberId: async () => ({ _serialized: '923001234567@c.us' }),
  });
  assert.equal(chatId, '923001234567@c.us');
});

test('replies to a privacy LID when the stored id is not a phone number', async () => {
  const chatId = await resolveChatId('109876543210987', {
    getNumberId: async () => null,
    getContactLidAndPhone: async () => [{ lid: '109876543210987@lid', pn: null }],
  });
  assert.equal(chatId, '109876543210987@lid');
});
