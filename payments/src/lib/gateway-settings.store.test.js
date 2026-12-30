'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { mergeGatewayConfig, publicConfigFor } = require('./gateway-settings.pure');

test('mergeGatewayConfig keeps blank secrets and updates public fields', () => {
  const merged = mergeGatewayConfig(
    'mpesa',
    {
      client_id: 'old-key',
      client_secret: 'old-secret',
      integrity_salt: 'old-passkey',
      merchant_id: '123456',
    },
    {
      client_id: 'new-key',
      client_secret: '',
      integrity_salt: '',
      merchant_id: '654321',
    },
  );

  assert.equal(merged.client_id, 'new-key');
  assert.equal(merged.client_secret, 'old-secret');
  assert.equal(merged.integrity_salt, 'old-passkey');
  assert.equal(merged.merchant_id, '654321');
});

test('publicConfigFor never returns secret values', () => {
  const { publicConfig, hasSecrets } = publicConfigFor('stripe', {
    public_key: 'pk_test_123',
    secret_key: 'sk_test_secret',
    webhook_secret: 'whsec_secret',
  });

  assert.deepEqual(publicConfig, { public_key: 'pk_test_123' });
  assert.equal(hasSecrets.secret_key, true);
  assert.equal(hasSecrets.webhook_secret, true);
  assert.equal(publicConfig.secret_key, undefined);
  assert.equal(publicConfig.webhook_secret, undefined);
});
