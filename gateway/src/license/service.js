'use strict';

const os = require('node:os');
const {
  isEnforcementEnabled,
  fetchPublicKey,
  activate,
  heartbeat,
  renew,
  status: crmStatus,
} = require('./client');
const { loadLicense, saveLicense, loadPublicKey, savePublicKey } = require('./store');
const { verifyLicense } = require('./verify');
const { evaluateLicense } = require('./evaluate');
const { observeClock } = require('./clock');

const DEFAULT_HEARTBEAT_MS = 6 * 60 * 60 * 1000; // 6 hours
const NEAR_NOT_AFTER_MS = 12 * 60 * 60 * 1000; // refresh sooner within 12h of not_after
/** How often /license/status may hit CRM for suspend/revoke/renew (default 60s). */
function onlineCheckIntervalMs() {
  const raw = Number(process.env.LICENSE_ONLINE_CHECK_MS);
  if (Number.isFinite(raw) && raw >= 5_000) return raw;
  return 60_000;
}

let cachedPublicKey = null;
let heartbeatTimer = null;
let heartbeatInFlight = false;
let onlineCheckInFlight = null;

function productCodeExpected() {
  const code = String(process.env.LICENSE_PRODUCT_CODE || '').trim();
  return code || null;
}

/**
 * Resolve Ed25519 public key for offline blob verification.
 * Order: LICENSE_PUBLIC_KEY env → process memory → LICENSE_DATA_DIR disk cache → CRM.
 * Env/CRM keys are written to disk so a restart without CRM still verifies.
 */
async function resolvePublicKey() {
  const fromEnv = String(process.env.LICENSE_PUBLIC_KEY || '').trim();
  if (fromEnv) {
    cachedPublicKey = fromEnv;
    try {
      savePublicKey(fromEnv);
    } catch (err) {
      console.warn('[license] failed to persist public key from env:', err.message || err);
    }
    return fromEnv;
  }
  if (cachedPublicKey) return cachedPublicKey;

  const fromDisk = loadPublicKey();
  if (fromDisk) {
    cachedPublicKey = fromDisk;
    return fromDisk;
  }

  if (!isEnforcementEnabled()) {
    throw Object.assign(new Error('License public key not available'), {
      code: 'not_configured',
      status: 503,
    });
  }
  const res = await fetchPublicKey();
  const key = String(res?.public_key || '').trim();
  if (!key) {
    throw Object.assign(new Error('CRM returned empty public key'), {
      code: 'not_configured',
      status: 503,
    });
  }
  cachedPublicKey = key;
  try {
    savePublicKey(key);
  } catch (err) {
    console.warn('[license] failed to persist public key from CRM:', err.message || err);
  }
  return key;
}

function attachClock(status, clock) {
  return {
    ...status,
    clock: {
      ok: clock.ok,
      reason: clock.reason,
      skew_ms: clock.skew_ms,
      local_now: clock.local_now,
      watermark_utc: clock.watermark_utc,
      trusted_utc: clock.trusted_utc,
      tolerance_ms: clock.tolerance_ms,
    },
  };
}

/**
 * Pull a fresh signed blob from CRM when the local cache is stale so admin
 * suspend/revoke/extend show up within ~1 minute instead of waiting for the
 * 6h heartbeat timer.
 * @param {ReturnType<typeof loadLicense>} stored
 */
/** Brief wait so a fast CRM reply updates status; offline POS never hangs on CRM. */
const ONLINE_SYNC_WAIT_MS = 1_500;

function waitBriefly(promise, ms = ONLINE_SYNC_WAIT_MS) {
  return Promise.race([
    Promise.resolve(promise).catch(() => null),
    new Promise((resolve) => setTimeout(resolve, ms)),
  ]);
}

async function syncOnlineIfDue(stored) {
  if (!stored?.instance_token || !isEnforcementEnabled()) return stored;

  const interval = onlineCheckIntervalMs();
  const last = stored.last_crm_check_at ? Date.parse(stored.last_crm_check_at) : 0;
  if (Number.isFinite(last) && Date.now() - last < interval) {
    return stored;
  }

  if (onlineCheckInFlight) {
    await waitBriefly(onlineCheckInFlight);
    return loadLicense() || stored;
  }

  onlineCheckInFlight = (async () => {
    try {
      const response = await crmStatus({ instance_token: stored.instance_token });
      await applySignedResponse(response, {
        instanceToken: stored.instance_token,
        onlineRefresh: false,
      });
      console.log('[license] online status sync ok →', response?.license?.status || response?.revoked);
    } catch (err) {
      console.warn('[license] online status sync failed:', err.message || err);
      // Soft-touch last_crm_check_at so we do not hammer CRM on every poll while offline.
      const current = loadLicense();
      if (current?.license && current?.signature) {
        saveLicense({
          license: current.license,
          signature: current.signature,
          instance_token: current.instance_token,
          revoked: current.revoked === true,
          last_crm_check_at: new Date(Date.now() - Math.floor(interval / 2)).toISOString(),
        });
      }
    } finally {
      onlineCheckInFlight = null;
    }
  })();

  await waitBriefly(onlineCheckInFlight);
  return loadLicense() || stored;
}

/**
 * Verify stored/CRM blob and return evaluate() result plus enforcement flag.
 * Clock watermark always runs (even when CRM license enforcement is off) so a
 * weak BIOS / rolled-back clock cannot backdate sales.
 */
async function buildStatus(options = {}) {
  const enforcement = isEnforcementEnabled();
  let stored = options.stored !== undefined ? options.stored : loadLicense();

  // Refresh from CRM on status polls (suspend/revoke) unless caller opts out.
  if (options.onlineRefresh !== false && enforcement && stored?.instance_token) {
    stored = await syncOnlineIfDue(stored);
  }

  const clock = observeClock({
    now: options.now,
    trustedUtc: options.trustedUtc,
    persist: options.persistClock !== false,
  });

  if (!clock.ok) {
    // Fail closed for POS/sales even when CRM license enforcement is off.
    return attachClock(
      {
        enforcement,
        state: 'locked',
        reason: clock.reason || 'clock_rollback',
        stale_refresh: false,
        expires_at: stored?.license?.expires_at || null,
        grace_ends_at: null,
        not_after: stored?.license?.not_after || null,
        product: stored?.license?.product || null,
        features: Array.isArray(stored?.license?.features) ? stored.license.features : [],
        status: stored?.license?.status || null,
        activated: !!(stored?.license && stored?.signature),
      },
      clock
    );
  }

  if (!enforcement) {
    return attachClock(
      {
        enforcement: false,
        state: 'ok',
        reason: 'enforcement_disabled',
        stale_refresh: false,
        expires_at: null,
        grace_ends_at: null,
        not_after: null,
        product: null,
        features: [],
        status: null,
        activated: false,
      },
      clock
    );
  }

  if (!stored?.license || !stored?.signature) {
    const missing = evaluateLicense({ license: null });
    return attachClock(
      {
        enforcement: true,
        ...missing,
        state: 'locked',
        reason: 'not_activated',
        activated: false,
      },
      clock
    );
  }

  let publicKey;
  try {
    publicKey = await resolvePublicKey();
  } catch (err) {
    // Without a key we cannot trust the blob — fail closed when enforcing.
    return attachClock(
      {
        enforcement: true,
        state: 'locked',
        reason: 'not_configured',
        stale_refresh: false,
        expires_at: stored.license?.expires_at || null,
        grace_ends_at: null,
        not_after: stored.license?.not_after || null,
        product: stored.license?.product || null,
        features: Array.isArray(stored.license?.features) ? stored.license.features : [],
        status: stored.license?.status || null,
        activated: true,
        error: err.message,
      },
      clock
    );
  }

  const verified = verifyLicense(stored.license, stored.signature, publicKey);
  const evaluated = evaluateLicense({
    license: stored.license,
    signature: stored.signature,
    revoked: stored.revoked === true,
    verified,
    now: options.now,
  });

  if (!verified) {
    return attachClock(
      {
        enforcement: true,
        ...evaluated,
        state: 'locked',
        reason: 'invalid_signature',
        activated: true,
      },
      clock
    );
  }

  // Treat missing activation as locked when enforcing; otherwise pass through.
  const state =
    evaluated.state === 'invalid' ? 'locked' : evaluated.state === 'missing' ? 'locked' : evaluated.state;

  return attachClock(
    {
      enforcement: true,
      ...evaluated,
      state,
      reason: state === 'locked' && evaluated.state === 'invalid' ? 'invalid_signature' : evaluated.reason,
      activated: true,
    },
    clock
  );
}

function assertProductMatch(license) {
  const expected = productCodeExpected();
  if (!expected) return;
  const actual = String(license?.product || '').trim();
  if (actual && actual !== expected) {
    throw Object.assign(
      new Error(`License product "${actual}" does not match required "${expected}"`),
      { code: 'product_mismatch', status: 403 }
    );
  }
}

/**
 * Apply a CRM signed response into the local store (keeps existing instance_token unless provided).
 */
async function applySignedResponse(response, { instanceToken, onlineRefresh = false } = {}) {
  if (!response?.license || !response?.signature) {
    throw Object.assign(new Error('CRM response missing license/signature'), {
      code: 'invalid_response',
      status: 502,
    });
  }

  assertProductMatch(response.license);

  const publicKey = await resolvePublicKey();
  const verified = verifyLicense(response.license, response.signature, publicKey);
  if (!verified) {
    throw Object.assign(new Error('CRM license signature failed verification'), {
      code: 'invalid_signature',
      status: 502,
    });
  }

  const token =
    response.instance_token ||
    instanceToken ||
    loadLicense()?.instance_token ||
    null;

  saveLicense({
    license: response.license,
    signature: response.signature,
    instance_token: token,
    revoked: response.revoked === true,
    last_crm_check_at: new Date().toISOString(),
  });

  return buildStatus({
    trustedUtc: response.serverDate || response.license?.issued_at || null,
    onlineRefresh,
  });
}

function defaultFingerprint() {
  try {
    return `posr:${os.hostname()}`;
  } catch {
    return undefined;
  }
}

async function activateLicense({ license_key, license_secret, label, fingerprint }) {
  if (!isEnforcementEnabled()) {
    throw Object.assign(new Error('LICENSE_API_BASE_URL is not configured'), {
      code: 'not_configured',
      status: 503,
    });
  }
  const key = String(license_key || '').trim();
  const secret = String(license_secret || '');
  if (!key || !secret) {
    throw Object.assign(new Error('license_key and license_secret are required'), {
      code: 'missing_credentials',
      status: 400,
    });
  }

  const response = await activate({
    license_key: key,
    license_secret: secret,
    fingerprint: fingerprint || defaultFingerprint(),
    label: label || os.hostname() || 'posr',
  });

  return applySignedResponse(response, { instanceToken: response.instance_token });
}

async function refreshWith(method) {
  if (!isEnforcementEnabled()) {
    return buildStatus();
  }
  const stored = loadLicense();
  if (!stored?.instance_token) {
    throw Object.assign(new Error('No instance token — activate a license first'), {
      code: 'not_activated',
      status: 400,
    });
  }

  const response = await method(stored.instance_token);
  return applySignedResponse(response, { instanceToken: stored.instance_token });
}

async function runHeartbeat() {
  return refreshWith(heartbeat);
}

async function runRenew() {
  return refreshWith(renew);
}

function nextHeartbeatDelayMs() {
  const stored = loadLicense();
  const notAfter = stored?.license?.not_after ? new Date(stored.license.not_after) : null;
  if (notAfter && !Number.isNaN(notAfter.getTime())) {
    const until = notAfter.getTime() - Date.now();
    if (until <= NEAR_NOT_AFTER_MS) {
      // Refresh more often when approaching not_after (min 15 minutes).
      return Math.max(15 * 60 * 1000, Math.min(DEFAULT_HEARTBEAT_MS, Math.floor(until / 2) || 15 * 60 * 1000));
    }
  }
  return DEFAULT_HEARTBEAT_MS;
}

async function tickHeartbeat() {
  if (heartbeatInFlight || !isEnforcementEnabled()) return;
  const stored = loadLicense();
  if (!stored?.instance_token) return;
  heartbeatInFlight = true;
  try {
    await runHeartbeat();
    console.log('[license] heartbeat ok');
  } catch (err) {
    console.warn('[license] heartbeat failed:', err.message || err);
  } finally {
    heartbeatInFlight = false;
  }
}

function scheduleHeartbeat() {
  if (heartbeatTimer) {
    clearTimeout(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (!isEnforcementEnabled()) return;

  const delay = nextHeartbeatDelayMs();
  heartbeatTimer = setTimeout(() => {
    void tickHeartbeat().finally(() => scheduleHeartbeat());
  }, delay);
  heartbeatTimer.unref?.();
}

/**
 * Boot: seed clock watermark, resolve public key (best effort), verify blob, heartbeat loop.
 */
async function startLicenseService() {
  // Always seed/observe the wall-clock watermark (sales anti-backdate), even
  // when CRM license enforcement is off.
  const clockBoot = observeClock();
  console.log(
    '[clock] watermark',
    clockBoot.ok ? 'ok' : `LOCKED (${clockBoot.reason})`,
    clockBoot.watermark_utc
  );

  if (!isEnforcementEnabled()) {
    console.log('[license] enforcement disabled (LICENSE_API_BASE_URL unset)');
    return;
  }

  console.log('[license] enforcement enabled →', process.env.LICENSE_API_BASE_URL);
  try {
    await resolvePublicKey();
    console.log('[license] public key ready');
  } catch (err) {
    console.warn('[license] could not load public key yet:', err.message || err);
  }

  const status = await buildStatus();
  console.log('[license] status:', status.state, status.reason);

  // Immediate refresh attempt if we have a token.
  void tickHeartbeat().finally(() => scheduleHeartbeat());
}

function stopLicenseService() {
  if (heartbeatTimer) {
    clearTimeout(heartbeatTimer);
    heartbeatTimer = null;
  }
}

module.exports = {
  isEnforcementEnabled,
  buildStatus,
  activateLicense,
  runHeartbeat,
  runRenew,
  startLicenseService,
  stopLicenseService,
  resolvePublicKey,
  applySignedResponse,
  // test helpers
  _internals: {
    nextHeartbeatDelayMs,
    defaultFingerprint,
    resetPublicKeyCache() {
      cachedPublicKey = null;
    },
  },
};
