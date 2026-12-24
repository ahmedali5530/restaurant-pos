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
    { from: '15551212', body: 'MENU', id: 'false_15551212@c.us_ABC' },
  );
});

test('ignores fromMe, groups, status, and empty bodies', () => {
  assert.equal(inboundPayloadFromMessage({ fromMe: true, from: '15551212@c.us', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, from: '123@g.us', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, from: 'status@broadcast', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, isStatus: true, from: '15551212@c.us', body: 'hi', id: { id: '1' } }), null);
  assert.equal(inboundPayloadFromMessage({ fromMe: false, from: '15551212@c.us', body: '   ', id: { id: '1' } }), null);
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
  } finally {
    if (previousUrl === undefined) delete process.env.POSR_API_URL;
    else process.env.POSR_API_URL = previousUrl;
    if (previousKey === undefined) delete process.env.WHATSAPP_API_KEY;
    else process.env.WHATSAPP_API_KEY = previousKey;
  }
});
