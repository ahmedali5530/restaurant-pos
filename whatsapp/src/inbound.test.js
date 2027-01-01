'use strict';

/**
 * WhatsApp Web inbound filters and LAN-only API forwarding.
 *
 *   bun test src/inbound.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  inboundPayloadFromMessage,
  resolveInboundPhone,
  isLanApiUrl,
  postInboundToApi,
} = require('./inbound');

test('forwards a customer text message as { from, body, id }', () => {
  assert.deepEqual(
    inboundPayloadFromMessage({
      fromMe: false,
      from: '15551212@c.us',
      body: ' MENU ',
      id: { _serialized: 'false_15551212@c.us_ABC' },
    }),
    { from: '15551212', body: 'MENU', id: 'false_15551212@c.us_ABC', chatId: '15551212@c.us' },
  );
});

test('maps a WhatsApp privacy LID to the customer phone number', async () => {
  const payload = inboundPayloadFromMessage({
    fromMe: false,
    from: '109876543210987@lid',
    body: 'hello',
    id: { _serialized: 'false_109876543210987@lid_ABC' },
  });
  assert.equal(payload.from, '109876543210987');
  const resolved = await resolveInboundPhone(
    {
      from: '109876543210987@lid',
      client: {
        getContactLidAndPhone: async () => [{ lid: '109876543210987@lid', pn: '923001234567@c.us' }],
      },
    },
    payload,
  );
  assert.equal(resolved.from, '923001234567');
});

test('ignores fromMe, groups, status, and empty bodies', () => {
  assert.equal(inboundPayloadFromMessage({ fromMe: true, from: '15551212@c.us', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, from: '123@g.us', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, from: 'status@broadcast', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, isStatus: true, from: '15551212@c.us', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, from: '15551212@c.us', body: '   ', id: { id: '1' } }), null);
});

test('forwards a WhatsApp location pin with coordinates', () => {
  assert.deepEqual(
    inboundPayloadFromMessage({
      fromMe: false,
      from: '15551212@c.us',
      body: '',
      type: 'location',
      location: { latitude: 31.52, longitude: 74.35, name: 'Home', address: 'Gulberg' },
      id: { _serialized: 'false_15551212@c.us_LOC' },
    }),
    {
      from: '15551212',
      body: '',
      id: 'false_15551212@c.us_LOC',
      chatId: '15551212@c.us',
      latitude: 31.52,
      longitude: 74.35,
      locationName: 'Home',
      locationAddress: 'Gulberg',
    },
  );
});

test('accepts a WhatsApp voice note with an empty body', () => {
  assert.deepEqual(
    inboundPayloadFromMessage({
      fromMe: false,
      from: '15551212@c.us',
      body: '',
      type: 'ptt',
      hasMedia: true,
      id: { _serialized: 'false_15551212@c.us_VOICE' },
    }),
    { from: '15551212', body: '', id: 'false_15551212@c.us_VOICE', chatId: '15551212@c.us', voice: true },
  );
});

test('accepts LAN API URLs and rejects public hosts', () => {
  assert.equal(isLanApiUrl('http://127.0.0.1:3140'), true);
  assert.equal(isLanApiUrl('http://api:3140'), true);
  assert.equal(isLanApiUrl('http://192.168.1.20:3140'), true);
  assert.equal(isLanApiUrl('https://pos.example.com'), false);
});

test('posts inbound text to the API with the sidecar API key', async () => {
  const previousUrl = process.env.POSR_API_URL;
  const previousKey = process.env.WHATSAPP_API_KEY;
  process.env.POSR_API_URL = 'http://127.0.0.1:3140';
  process.env.WHATSAPP_API_KEY = 'sidecar-key';
  const calls = [];
  try {
    const result = await postInboundToApi(
      { from: '15551212', body: 'MENU', id: 'msg-1' },
      async (url, options) => {
        calls.push({ url, options });
        return { ok: true, status: 200, text: async () => '' };
      },
    );
    assert.equal(result.ok, true);
    assert.equal(calls[0].url, 'http://127.0.0.1:3140/notifications/whatsapp/inbound');
    assert.equal(calls[0].options.headers.Authorization, 'Bearer sidecar-key');
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      from: '15551212',
      body: 'MENU',
      id: 'msg-1',
    });
    const locationCalls = [];
    await postInboundToApi(
      { from: '15551212', body: '', id: 'msg-loc', latitude: 31.52, longitude: 74.35, locationAddress: 'Gulberg' },
      async (url, options) => {
        locationCalls.push({ url, options });
        return { ok: true, status: 200, text: async () => '' };
      },
    );
    assert.deepEqual(JSON.parse(locationCalls[0].options.body), {
      from: '15551212',
      body: '',
      id: 'msg-loc',
      latitude: 31.52,
      longitude: 74.35,
      locationAddress: 'Gulberg',
    });
  } finally {
    if (previousUrl === undefined) delete process.env.POSR_API_URL;
    else process.env.POSR_API_URL = previousUrl;
    if (previousKey === undefined) delete process.env.WHATSAPP_API_KEY;
    else process.env.WHATSAPP_API_KEY = previousKey;
  }
});
