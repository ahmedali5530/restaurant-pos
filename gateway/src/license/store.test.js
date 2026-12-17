'use strict';

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'posr-license-store-'));
const dataDir = path.join(tmpRoot, 'license-data');

before(() => {
  process.env.LICENSE_DATA_DIR = dataDir;
});

beforeEach(() => {
  fs.rmSync(dataDir, { recursive: true, force: true });
  // Reload module so resolveDataDir sees the env (already set) and store is empty.
  delete require.cache[require.resolve('./store')];
});

after(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  delete process.env.LICENSE_DATA_DIR;
});

test('savePublicKey / loadPublicKey round-trip', () => {
  const { savePublicKey, loadPublicKey, publicKeyPath } = require('./store');
  const key = 'dGVzdC1wdWJsaWMta2V5LTMyYnl0ZXMhISE=';
  assert.equal(savePublicKey(key), key);
  assert.equal(loadPublicKey(), key);
  assert.ok(fs.existsSync(publicKeyPath()));
  assert.equal(fs.readFileSync(publicKeyPath(), 'utf8').trim(), key);
});

test('savePublicKey ignores empty and skips rewrite when unchanged', () => {
  const { savePublicKey, loadPublicKey } = require('./store');
  assert.equal(savePublicKey(''), null);
  assert.equal(loadPublicKey(), null);
  const key = 'abc123';
  savePublicKey(key);
  const again = savePublicKey(key);
  assert.equal(again, key);
  assert.equal(loadPublicKey(), key);
});

test('license.json and public-key.txt live under LICENSE_DATA_DIR', () => {
  const { saveLicense, loadLicense, savePublicKey, loadPublicKey, storePath, publicKeyPath } =
    require('./store');
  saveLicense({
    license: { v: 1, product: 'posr', status: 'active' },
    signature: 'sig',
    instance_token: 'tok',
  });
  savePublicKey('pk-from-crm');
  assert.equal(path.dirname(storePath()), dataDir);
  assert.equal(path.dirname(publicKeyPath()), dataDir);
  assert.equal(loadLicense()?.instance_token, 'tok');
  assert.equal(loadPublicKey(), 'pk-from-crm');
});
