'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_DIR = path.resolve(__dirname, '../../data');
const STORE_FILENAME = 'license.json';
const PUBLIC_KEY_FILENAME = 'public-key.txt';

function resolveDataDir() {
  const fromEnv = String(process.env.LICENSE_DATA_DIR || '').trim();
  return fromEnv ? path.resolve(fromEnv) : DEFAULT_DIR;
}

function storePath() {
  return path.join(resolveDataDir(), STORE_FILENAME);
}

function publicKeyPath() {
  return path.join(resolveDataDir(), PUBLIC_KEY_FILENAME);
}

/**
 * @returns {{
 *   license: Record<string, any>,
 *   signature: string,
 *   instance_token: string,
 *   revoked?: boolean,
 *   updated_at?: string,
 *   last_crm_check_at?: string,
 * }|null}
 */
function loadLicense() {
  const file = storePath();
  try {
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.license || !parsed.signature) return null;
    return parsed;
  } catch (err) {
    console.warn('[license] failed to read store:', err.message || err);
    return null;
  }
}

/**
 * @param {{
 *   license: Record<string, any>,
 *   signature: string,
 *   instance_token?: string|null,
 *   revoked?: boolean,
 *   last_crm_check_at?: string|null,
 * }} data
 */
function saveLicense(data) {
  const dir = resolveDataDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const existing = loadLicense();
  const payload = {
    license: data.license,
    signature: data.signature,
    instance_token:
      data.instance_token != null && data.instance_token !== ''
        ? data.instance_token
        : existing?.instance_token || null,
    revoked: data.revoked === true,
    updated_at: new Date().toISOString(),
    last_crm_check_at:
      data.last_crm_check_at != null
        ? data.last_crm_check_at
        : existing?.last_crm_check_at || null,
  };
  const file = storePath();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // best-effort on platforms that ignore mode
  }
  return payload;
}

function clearLicense() {
  const file = storePath();
  try {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  } catch (err) {
    console.warn('[license] failed to clear store:', err.message || err);
  }
}

/**
 * Cached CRM Ed25519 public key (base64). Persisted so offline cold starts can
 * verify license.json without contacting CRM again.
 * @returns {string|null}
 */
function loadPublicKey() {
  const file = publicKeyPath();
  try {
    if (!fs.existsSync(file)) return null;
    const key = String(fs.readFileSync(file, 'utf8') || '').trim();
    return key || null;
  } catch (err) {
    console.warn('[license] failed to read public key cache:', err.message || err);
    return null;
  }
}

/**
 * @param {string} publicKey base64 Ed25519 public key
 * @returns {string|null} normalized key, or null if empty
 */
function savePublicKey(publicKey) {
  const key = String(publicKey || '').trim();
  if (!key) return null;
  const existing = loadPublicKey();
  if (existing === key) return key;

  const dir = resolveDataDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = publicKeyPath();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${key}\n`, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // best-effort on platforms that ignore mode
  }
  return key;
}

module.exports = {
  loadLicense,
  saveLicense,
  clearLicense,
  loadPublicKey,
  savePublicKey,
  storePath,
  publicKeyPath,
  resolveDataDir,
};
