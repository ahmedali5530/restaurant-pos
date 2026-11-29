'use strict';

/**
 * Derive license UI/enforcement state from a verified payload + wire flags.
 *
 * States:
 *   - ok: active and within commercial + refresh horizon
 *   - grace: past expires_at but within grace_days
 *   - locked: revoked/suspended/expired past grace (or missing when enforced)
 *   - missing: no stored license (caller decides if that locks)
 *   - invalid: signature/payload failed verification
 *
 * Extra flag `stale_refresh` when past not_after but not yet locked.
 */

const LOCKED_STATUSES = new Set(['revoked', 'suspended', 'expired']);

/**
 * @param {string|Date|null|undefined} value
 * @returns {Date|null}
 */
function parseUtc(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * @param {Date} expiresAt
 * @param {number} graceDays
 * @returns {Date}
 */
function graceEndsAt(expiresAt, graceDays) {
  const days = Number.isFinite(graceDays) ? Math.max(0, Math.floor(graceDays)) : 0;
  return new Date(expiresAt.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * @param {{
 *   license?: Record<string, any>|null,
 *   signature?: string|null,
 *   revoked?: boolean,
 *   verified?: boolean,
 *   now?: Date,
 * }} input
 */
function evaluateLicense(input = {}) {
  const now = input.now instanceof Date ? input.now : new Date();
  const license = input.license;

  if (!license || typeof license !== 'object') {
    return {
      state: 'missing',
      reason: 'not_activated',
      stale_refresh: false,
      expires_at: null,
      grace_ends_at: null,
      not_after: null,
      product: null,
      features: [],
      status: null,
    };
  }

  if (input.verified === false) {
    return {
      state: 'invalid',
      reason: 'invalid_signature',
      stale_refresh: false,
      expires_at: license.expires_at || null,
      grace_ends_at: null,
      not_after: license.not_after || null,
      product: license.product || null,
      features: Array.isArray(license.features) ? license.features : [],
      status: license.status || null,
    };
  }

  const expiresAt = parseUtc(license.expires_at);
  const notAfter = parseUtc(license.not_after);
  const graceDays = Number(license.grace_days);
  const graceEnd = expiresAt ? graceEndsAt(expiresAt, graceDays) : null;
  const status = String(license.status || '').toLowerCase();
  const revokedFlag = input.revoked === true;
  const features = Array.isArray(license.features) ? license.features : [];

  const base = {
    expires_at: expiresAt ? expiresAt.toISOString() : license.expires_at || null,
    grace_ends_at: graceEnd ? graceEnd.toISOString() : null,
    not_after: notAfter ? notAfter.toISOString() : license.not_after || null,
    product: license.product || null,
    features,
    status: status || null,
  };

  if (revokedFlag || LOCKED_STATUSES.has(status)) {
    const reason =
      status === 'suspended' || (revokedFlag && status === 'suspended')
        ? 'suspended'
        : status === 'revoked' || revokedFlag
          ? 'revoked'
          : 'expired';
    return {
      state: 'locked',
      reason,
      stale_refresh: false,
      ...base,
    };
  }

  if (graceEnd && now.getTime() > graceEnd.getTime()) {
    return {
      state: 'locked',
      reason: 'expired',
      stale_refresh: false,
      ...base,
    };
  }

  const pastExpiry = expiresAt && now.getTime() > expiresAt.getTime();
  const staleRefresh = !!(notAfter && now.getTime() > notAfter.getTime());

  if (pastExpiry) {
    return {
      state: 'grace',
      reason: 'past_expiry',
      stale_refresh: staleRefresh,
      ...base,
    };
  }

  return {
    state: 'ok',
    reason: staleRefresh ? 'stale_refresh' : 'active',
    stale_refresh: staleRefresh,
    ...base,
  };
}

module.exports = {
  evaluateLicense,
  graceEndsAt,
  parseUtc,
  LOCKED_STATUSES,
};
