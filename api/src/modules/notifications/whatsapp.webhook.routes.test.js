'use strict';

/**
 * Public WhatsApp webhook routes reject bad Meta/Twilio signatures
 * without a POS session.
 *
 *   bun test src/modules/notifications/whatsapp.webhook.routes.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';
process.env.WHATSAPP_META_VERIFY_TOKEN = 'verify-me';
process.env.WHATSAPP_META_APP_SECRET = 'app-secret';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const express = require('express');
const { webhookRouter } = require('./whatsapp.webhook.routes');

function createApp() {
  const app = express();
  app.use(express.json({
    verify(req, _res, buf) {
      req.rawBody = buf;
    },
  }));
  app.use('/notifications', webhookRouter);
  return app;
}

async function withServer(fn) {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const httpServer = app.listen(0, '127.0.0.1', () => resolve(httpServer));
  });
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

test('Meta GET verify returns the hub challenge without session auth', async () => {
  await withServer(async (base) => {
    const response = await fetch(
      `${base}/notifications/whatsapp/webhooks/meta?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=9988`,
    );
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '9988');
  });
});

test('Meta POST rejects a missing or invalid X-Hub-Signature-256', async () => {
  await withServer(async (base) => {
    const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
    const missing = await fetch(`${base}/notifications/whatsapp/webhooks/meta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    assert.equal(missing.status, 403);

    const invalid = await fetch(`${base}/notifications/whatsapp/webhooks/meta`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': 'sha256=00',
      },
      body,
    });
    assert.equal(invalid.status, 403);
  });
});

test('Meta POST accepts a valid signature for a status-only payload', async () => {
  await withServer(async (base) => {
    const body = JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { statuses: [{ id: 'wamid.status', status: 'read' }] } }] }],
    });
    const digest = crypto.createHmac('sha256', 'app-secret').update(body).digest('hex');
    const response = await fetch(`${base}/notifications/whatsapp/webhooks/meta`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': `sha256=${digest}`,
      },
      body,
    });
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'EVENT_RECEIVED');
  });
});

test('Twilio POST rejects a missing signature', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/notifications/whatsapp/webhooks/twilio`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'From=whatsapp%3A%2B15551212&Body=MENU&MessageSid=SM1&SmsStatus=received',
    });
    assert.equal(response.status, 403);
  });
});

test('Web inbound rejects a missing sidecar API key', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/notifications/whatsapp/inbound`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: '15551212', body: 'MENU', id: 'msg-1' }),
    });
    assert.equal(response.status, 401);
  });
});
