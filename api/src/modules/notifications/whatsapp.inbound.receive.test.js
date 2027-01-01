'use strict';

/**
 * Unit tests for the shared WhatsApp inbound receive path.
 *
 *   bun test src/modules/notifications/whatsapp.inbound.receive.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { receiveInboundText } = require('./whatsapp.inbound.receive');

function configured(provider = 'web') {
  return { configured: true, provider, authToken: 'sidecar-key', from: '15550000' };
}

test('ignores inbound text when WhatsApp is not configured', async () => {
  const result = await receiveInboundText(
    { provider: 'web', from: '15551212', body: 'MENU', id: 'wamid.1' },
    {
      getChannelTransportConfig: async () => ({ configured: false, provider: 'web' }),
      findMessageByProviderId: async () => {
        throw new Error('should not look up duplicates');
      },
      recordInboundMessage: async () => {
        throw new Error('should not store');
      },
    },
  );
  assert.equal(result.skipped, true);
  assert.equal(result.reason, 'unconfigured');
  assert.equal(result.stored, false);
});

test('ignores inbound text from an empty sender', async () => {
  const result = await receiveInboundText(
    { provider: 'web', from: '   ', body: 'MENU', id: 'wamid.1' },
    {
      getChannelTransportConfig: async () => configured('web'),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async () => {
        throw new Error('should not store');
      },
    },
  );
  assert.equal(result.reason, 'empty_sender');
});

test('keeps custom provider send-only', async () => {
  const result = await receiveInboundText(
    { provider: 'custom', from: '15551212', body: 'MENU', id: 'wamid.1' },
    {
      getChannelTransportConfig: async () => configured('custom'),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async () => {
        throw new Error('should not store');
      },
    },
  );
  assert.equal(result.reason, 'send_only_provider');
});

test('skips a provider message id that was already stored', async () => {
  let recorded = false;
  const result = await receiveInboundText(
    { provider: 'meta', from: '15551212', body: 'HOURS', id: 'wamid.dup' },
    {
      getChannelTransportConfig: async () => configured('meta'),
      findMessageByProviderId: async (id) => {
        assert.equal(id, 'wamid.dup');
        return { id: 'whatsapp_message:m1', provider_message_id: id };
      },
      recordInboundMessage: async () => {
        recorded = true;
        return { duplicate: false };
      },
    },
  );
  assert.equal(result.reason, 'duplicate');
  assert.equal(result.duplicate, true);
  assert.equal(recorded, false);
});

test('treats recordInboundMessage duplicate as already stored', async () => {
  const result = await receiveInboundText(
    { provider: 'twilio', from: 'whatsapp:+15551212', body: 'HELP', id: 'SM1' },
    {
      getChannelTransportConfig: async () => configured('twilio'),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async (input) => {
        assert.equal(input.phone, 'whatsapp:+15551212');
        assert.equal(input.providerMessageId, 'SM1');
        return { duplicate: true, conversation: { phone: '15551212' }, message: { body: 'HELP' } };
      },
    },
  );
  assert.equal(result.stored, false);
  assert.equal(result.duplicate, true);
  assert.equal(result.reason, 'duplicate');
});

test('stores a new inbound text and marks it ready for auto-reply', async () => {
  const result = await receiveInboundText(
    { provider: 'web', from: '15551212', body: 'MENU', id: 'wamid.new', customerName: 'Alex' },
    {
      getChannelTransportConfig: async () => configured('web'),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async (input) => {
        assert.equal(input.customerName, 'Alex');
        return {
          duplicate: false,
          conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
          message: { id: 'whatsapp_message:m1', body: 'MENU', direction: 'in' },
        };
      },
    },
  );
  assert.equal(result.stored, true);
  assert.equal(result.skipped, false);
  assert.equal(result.body, 'MENU');
  assert.equal(result.phone, '15551212');
});

test('stores a WhatsApp location pin as a readable body and keeps the coords', async () => {
  let recordedBody = '';
  let replyLocation = null;
  const result = await receiveInboundText(
    { provider: 'web', from: '15551212', body: '', id: 'wamid.loc', latitude: 31.52, longitude: 74.35, locationAddress: 'Gulberg' },
    {
      getChannelTransportConfig: async () => configured('web'),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async (input) => {
        recordedBody = input.body;
        return {
          duplicate: false,
          conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
          message: { id: 'whatsapp_message:m2', body: input.body, direction: 'in' },
        };
      },
      maybeAutoReply: async (stored) => {
        replyLocation = stored.location;
        return { replied: false };
      },
    },
  );
  assert.equal(result.stored, true);
  assert.equal(recordedBody, '[location] 31.52, 74.35 — Gulberg');
  assert.equal(result.body, recordedBody);
  assert.equal(replyLocation.lat, 31.52);
  assert.equal(replyLocation.lng, 74.35);
});

test('ignores a webhook for a provider that is not currently active', async () => {
  const result = await receiveInboundText(
    { provider: 'meta', from: '15551212', body: 'MENU', id: 'wamid.1' },
    {
      getChannelTransportConfig: async () => configured('twilio'),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async () => {
        throw new Error('should not store');
      },
    },
  );
  assert.equal(result.reason, 'inactive_provider');
});
