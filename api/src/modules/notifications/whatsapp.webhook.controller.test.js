'use strict';

/**
 * Payload extraction for Meta and Twilio inbound webhooks.
 *
 *   bun test src/modules/notifications/whatsapp.webhook.controller.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  extractMetaInboundMessages,
  extractTwilioInbound,
} = require('./whatsapp.webhook.controller');

test('extracts a Meta location pin with coordinates', () => {
  const messages = extractMetaInboundMessages({
    object: 'whatsapp_business_account',
    entry: [{
      changes: [{
        value: {
          metadata: { display_phone_number: '15550000' },
          contacts: [{ wa_id: '15551212', profile: { name: 'Alex' } }],
          messages: [{
            from: '15551212',
            id: 'wamid.loc',
            type: 'location',
            location: { latitude: 31.52, longitude: 74.35, name: 'Home', address: 'Gulberg' },
          }],
        },
      }],
    }],
  });
  assert.deepEqual(messages, [{
    from: '15551212',
    body: '',
    id: 'wamid.loc',
    latitude: 31.52,
    longitude: 74.35,
    locationName: 'Home',
    locationAddress: 'Gulberg',
    customerName: 'Alex',
  }]);
});

test('extracts Meta text and audio messages and ignores statuses, echoes, and images', () => {
  const messages = extractMetaInboundMessages({
    object: 'whatsapp_business_account',
    entry: [{
      changes: [{
        value: {
          metadata: { display_phone_number: '15550000' },
          contacts: [{ wa_id: '15551212', profile: { name: 'Alex' } }],
          statuses: [{ id: 'wamid.status', status: 'delivered' }],
          messages: [
            { from: '15551212', id: 'wamid.text', type: 'text', text: { body: 'MENU' } },
            { from: '15550000', id: 'wamid.echo', type: 'text', text: { body: 'echo' } },
            { from: '15551212', id: 'wamid.image', type: 'image', image: { id: 'media' } },
            { from: '15551212', id: 'wamid.voice', type: 'audio', audio: { id: 'media-voice', mime_type: 'audio/ogg; codecs=opus', voice: true } },
          ],
        },
      }],
    }],
  });
  assert.deepEqual(messages, [{
    from: '15551212',
    body: 'MENU',
    id: 'wamid.text',
    customerName: 'Alex',
  }, {
    from: '15551212',
    body: '',
    id: 'wamid.voice',
    mediaId: 'media-voice',
    mimeType: 'audio/ogg; codecs=opus',
    customerName: 'Alex',
  }]);
});

test('extracts a Twilio location pin', () => {
  assert.deepEqual(
    extractTwilioInbound({
      From: 'whatsapp:+15551212',
      To: 'whatsapp:+15550000',
      Body: '',
      Latitude: '31.52',
      Longitude: '74.35',
      Address: 'Gulberg',
      Label: 'Home',
      MessageSid: 'SMLOC',
      SmsStatus: 'received',
      ProfileName: 'Alex',
    }, 'whatsapp:+15550000'),
    {
      from: 'whatsapp:+15551212',
      body: '',
      id: 'SMLOC',
      customerName: 'Alex',
      latitude: 31.52,
      longitude: 74.35,
      locationName: 'Home',
      locationAddress: 'Gulberg',
    },
  );
});

test('extracts a Twilio inbound text and ignores status callbacks and echoes', () => {
  assert.deepEqual(
    extractTwilioInbound({
      From: 'whatsapp:+15551212',
      To: 'whatsapp:+15550000',
      Body: 'HOURS',
      MessageSid: 'SM123',
      SmsStatus: 'received',
      ProfileName: 'Alex',
    }, 'whatsapp:+15550000'),
    {
      from: 'whatsapp:+15551212',
      body: 'HOURS',
      id: 'SM123',
      customerName: 'Alex',
    },
  );

  assert.equal(
    extractTwilioInbound({
      From: 'whatsapp:+15551212',
      Body: 'HOURS',
      MessageSid: 'SM123',
      SmsStatus: 'delivered',
    }, '15550000'),
    null,
  );

  assert.equal(
    extractTwilioInbound({
      From: 'whatsapp:+15550000',
      Body: 'outbound echo',
      MessageSid: 'SM999',
      SmsStatus: 'received',
    }, '+15550000'),
    null,
  );
});
