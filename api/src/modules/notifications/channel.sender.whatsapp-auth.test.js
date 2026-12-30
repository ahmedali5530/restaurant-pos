'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { whatsappGatewayRequest, whatsappGatewayTokens } = require('./channel.sender');

describe('whatsappGatewayTokens', () => {
  it('keeps the saved API key and the POS session as fallbacks', () => {
    assert.deepEqual(
      whatsappGatewayTokens({ authToken: 'sidecar-key' }, { sessionToken: 'pos-session' }),
      ['sidecar-key', 'pos-session'],
    );
  });

  it('uses the POS session when no API key is saved', () => {
    assert.deepEqual(
      whatsappGatewayTokens({}, { sessionToken: 'Bearer pos-session' }),
      ['pos-session'],
    );
  });
});

describe('whatsappGatewayRequest auth fallback', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = async () => {
      throw new Error('fetch was not mocked');
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('retries with the POS session when the saved API key is rejected', async () => {
    const seen = [];
    global.fetch = async (_url, init) => {
      const auth = String(init.headers.Authorization || '');
      seen.push(auth);
      if (auth === 'Bearer sidecar-key') {
        return {
          ok: false,
          status: 401,
          text: async () => JSON.stringify({ ok: false, error: 'Invalid or expired session' }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true, status: 'qr' }),
      };
    };

    const payload = await whatsappGatewayRequest(
      { url: 'http://192.168.1.10:3144', authToken: 'sidecar-key' },
      '/session/start',
      { method: 'POST', body: {}, sessionToken: 'pos-session' },
    );

    assert.deepEqual(seen, ['Bearer sidecar-key', 'Bearer pos-session']);
    assert.equal(payload.status, 'qr');
  });

  it('does not surface a sidecar 401 as an expired POS session', async () => {
    global.fetch = async () => ({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ ok: false, error: 'Invalid or expired session' }),
    });

    await assert.rejects(
      () => whatsappGatewayRequest(
        { url: 'http://192.168.1.10:3144', authToken: 'sidecar-key' },
        '/session/logout',
        { method: 'POST', body: {} },
      ),
      (err) => {
        assert.equal(err.statusCode, 502);
        assert.equal(err.message, 'WhatsApp gateway authentication failed');
        return true;
      },
    );
  });
});
