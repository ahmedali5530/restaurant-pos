'use strict';

/**
 * Voice inbound payload handling and transcript handoff.
 *
 *   bun test src/modules/notifications/whatsapp.voice.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { decodeAudioBase64, prepareInboundVoice, languageFromLocale, transcribeLanguage, preferUrduTranscript } = require('./whatsapp.voice');
const { receiveInboundText } = require('./whatsapp.inbound.receive');

test('maps restaurant locales onto TinyASR language codes', () => {
  assert.equal(languageFromLocale('pt-br'), 'pt');
  assert.equal(languageFromLocale('EN'), 'en');
  assert.equal(languageFromLocale('ur-PK'), 'ur');
});

test('prefers an Urdu transcript when auto-detect returned English or empty text', () => {
  assert.equal(preferUrduTranscript('', 'ہیلو۔'), 'ہیلو۔');
  assert.equal(preferUrduTranscript('Menu decade.', 'مینو دے دیں۔'), 'مینو دے دیں۔');
  assert.equal(preferUrduTranscript('Hello!', 'Hello.'), 'Hello!');
  assert.equal(preferUrduTranscript('مینو دے دی۔', 'مینو دے دیں۔'), 'مینو دے دی۔');
});

test('auto-detects WhatsApp voice language unless TinyASR is pinned', () => {
  const previous = process.env.TINYASR_LANG;
  process.env.TINYASR_LANG = 'en';
  assert.equal(transcribeLanguage(), 'auto');
  process.env.TINYASR_LANG = 'ur';
  assert.equal(transcribeLanguage(), 'ur');
  process.env.TINYASR_LANG = previous;
});

test('decodes a small base64 voice payload', () => {
  const buffer = decodeAudioBase64(Buffer.from('ogg-bytes').toString('base64'));
  assert.equal(buffer.toString(), 'ogg-bytes');
});

test('prepareInboundVoice returns the transcript for a web audio payload', async () => {
  const result = await prepareInboundVoice(
    { audioBase64: Buffer.from('ogg').toString('base64'), mimeType: 'audio/ogg' },
    {
      getChannelTransportConfig: async () => ({ configured: true, provider: 'web' }),
      transcribeAudio: async () => 'MENU',
    },
  );
  assert.equal(result.ok, true);
  assert.equal(result.text, 'MENU');
});

test('receiveInboundText stores a voice transcript and replies from it', async () => {
  const stored = [];
  const result = await receiveInboundText(
    {
      provider: 'web',
      from: '15551212',
      id: 'wamid.voice',
      audioBase64: Buffer.from('ogg').toString('base64'),
      mimeType: 'audio/ogg',
    },
    {
      getChannelTransportConfig: async () => ({ configured: true, provider: 'web', inboundEnabled: true }),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async (row) => {
        stored.push(row);
        return {
          conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
          message: { body: row.body, direction: 'in' },
        };
      },
      prepareInboundVoice: async () => ({ ok: true, text: 'MENU', fromVoice: true }),
      maybeAutoReply: async (storedResult) => {
        assert.equal(storedResult.body, '[voice] MENU');
        assert.equal(storedResult.fromVoice, true);
        return { replied: true, kind: 'menu', body: 'Menu' };
      },
    },
  );
  assert.equal(result.stored, true);
  assert.equal(stored[0].body, '[voice] MENU');
  assert.equal(result.reply.kind, 'menu');
});
