'use strict';

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const { canonicalize } = require('./canonicalize');

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'posr-license-offline-'));
const dataDir = path.join(tmpRoot, 'license-data');

function generatePair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  const rawPublic = spki.subarray(spki.length - 32);
  return {
    publicKeyBase64: rawPublic.toString('base64'),
    privateKey,
  };
}

function sign(privateKey, payload) {
  const canonical = canonicalize(payload);
  return crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKey).toString('base64');
}

before(() => {
  process.env.LICENSE_DATA_DIR = dataDir;
  process.env.LICENSE_API_BASE_URL = 'https://crm.example.invalid';
  delete process.env.LICENSE_PUBLIC_KEY;
});

beforeEach(() => {
  fs.rmSync(dataDir, { recursive: true, force: true });
  delete require.cache[require.resolve('./store')];
  delete require.cache[require.resolve('./service')];
  delete require.cache[require.resolve('./client')];
});

after(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  delete process.env.LICENSE_DATA_DIR;
  delete process.env.LICENSE_API_BASE_URL;
  delete process.env.LICENSE_PUBLIC_KEY;
});

test('resolvePublicKey uses disk cache when CRM is unreachable', async () => {
  const { savePublicKey } = require('./store');
  const { resolvePublicKey, _internals } = require('./service');
  _internals.resetPublicKeyCache();
  const key = 'disk-cached-public-key';
  savePublicKey(key);
  const resolved = await resolvePublicKey();
  assert.equal(resolved, key);
});

test('buildStatus verifies offline from license.json + public-key.txt', async () => {
  const { publicKeyBase64, privateKey } = generatePair();
  const license = {
    v: 1,
    product: 'posr',
    status: 'active',
    expires_at: '2099-12-31T00:00:00Z',
    not_after: '2099-12-01T00:00:00Z',
    grace_days: 7,
    features: ['pos'],
  };
  const signature = sign(privateKey, license);

  const { saveLicense, savePublicKey } = require('./store');
  saveLicense({
    license,
    signature,
    instance_token: 'instance-offline',
    last_crm_check_at: new Date().toISOString(),
  });
  savePublicKey(publicKeyBase64);

  const { buildStatus, _internals } = require('./service');
  _internals.resetPublicKeyCache();

  const status = await buildStatus({
    onlineRefresh: false,
    persistClock: false,
    now: new Date('2026-12-17T12:00:00Z'),
  });

  assert.equal(status.enforcement, true);
  assert.equal(status.state, 'ok');
  assert.equal(status.activated, true);
  assert.notEqual(status.reason, 'not_configured');
});
