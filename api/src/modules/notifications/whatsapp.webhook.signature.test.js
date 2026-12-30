'use strict';

/**
 * Signature helpers for Meta, Twilio, and the WhatsApp Web sidecar key.
 *
 *   bun test src/modules/notifications/whatsapp.webhook.signature.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const {
  verifyMetaChallenge,
  verifyMetaSignature,
  computeTwilioSignature,
  verifyTwilioSignature,
  verifySidecarApiKey,
} = require('./whatsapp.webhook.signature');

async function withEnv(env, fn) {
  const keys = Object.keys(env);
  const previous = {};
  for (const key of keys) previous[key] = process.env[key];
  Object.assign(process.env, env);
  try {
    return await fn();
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test('accepts a matching Meta verify token and rejects a mismatch', async () => {
  await withEnv({ WHATSAPP_META_VERIFY_TOKEN: 'verify-me' }, () => {
    const ok = verifyMetaChallenge({
      mode: 'subscribe',
      token: 'verify-me',
      challenge: '12345',
    });
    assert.equal(ok.ok, true);
    assert.equal(ok.challenge, '12345');

    const bad = verifyMetaChallenge({
      mode: 'subscribe',
      token: 'wrong',
      challenge: '12345',
    });
    assert.equal(bad.ok, false);
  });
});

test('verifies Meta X-Hub-Signature-256 over the raw body', () => {
  const secret = 'app-secret';
  const raw = Buffer.from('{"object":"whatsapp_business_account"}', 'utf8');
  const digest = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  assert.equal(verifyMetaSignature(raw, `sha256=${digest}`, secret), true);
  assert.equal(verifyMetaSignature(raw, 'sha256=deadbeef', secret), false);
  assert.equal(verifyMetaSignature(raw, `sha256=${digest}`, ''), false);
});

test('verifies a Twilio signature with the saved auth token', () => {
  const url = 'https://pos.example.com/notifications/whatsapp/webhooks/twilio';
  const params = { From: 'whatsapp:+15551212', Body: 'MENU', MessageSid: 'SM1' };
  const token = 'twilio-auth';
  const signature = computeTwilioSignature(url, params, token);
  assert.equal(verifyTwilioSignature({ url, params, signature, authToken: token }), true);
  assert.equal(verifyTwilioSignature({ url, params, signature, authToken: 'other' }), false);
  assert.equal(verifyTwilioSignature({ url, params, signature: 'nope', authToken: token }), false);
});

test('accepts the sidecar API key from env or saved Web config', async () => {
  await withEnv({ WHATSAPP_API_KEY: 'env-key' }, () => {
    assert.equal(verifySidecarApiKey('env-key', { provider: 'meta' }), true);
    assert.equal(verifySidecarApiKey('saved-key', { provider: 'web', authToken: 'saved-key' }), true);
    assert.equal(verifySidecarApiKey('wrong', { provider: 'web', authToken: 'saved-key' }), false);
  });
});
