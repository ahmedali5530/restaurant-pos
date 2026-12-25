'use strict';

/**
 * Durable wall-clock watermark to detect system clock rollback.
 *
 * Solves two problems:
 *  1. License expiry bypass by setting the PC clock backward
 *  2. Weak CMOS/BIOS battery resetting the clock so new sales land on past dates
 *
 * Strategy (local only — no CRM / internet time):
 *  - Persist the highest local UTC instant we have ever observed
 *  - On each observe, if local now is behind the watermark (beyond tolerance) → fail
 *  - Also compare wall time vs process monotonic elapsed time for mid-run jumps
 */

const fs = require('node:fs');
const path = require('node:path');
const { resolveDataDir } = require('./store');

const WATERMARK_FILE = 'clock-watermark.json';

const DEFAULT_SKEW_TOLERANCE_MS = 30 * 60 * 1000;

/**
 * Default 30 minutes — absorbs NTP step / VM suspend / CMOS drift without allowing day-scale rollback.
 * Empty env must not become 0: Docker Compose `${VAR:-}` injects "" and Number("") === 0,
 * which would lock on millisecond jitter and overlapping status polls.
 */
function skewToleranceMs() {
  const text = String(process.env.LICENSE_CLOCK_SKEW_TOLERANCE_MS ?? '').trim();
  if (!text) return DEFAULT_SKEW_TOLERANCE_MS;
  const raw = Number(text);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return DEFAULT_SKEW_TOLERANCE_MS;
}

let processAnchorWallMs = Date.now();
let processAnchorMonoNs = process.hrtime.bigint();

function watermarkPath() {
  return path.join(resolveDataDir(), WATERMARK_FILE);
}

/**
 * @returns {{ watermark_utc: string, trusted_utc?: string|null, updated_at: string, source?: string }|null}
 */
function loadWatermark() {
  const file = watermarkPath();
  try {
    if (!fs.existsSync(file)) return null;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!parsed?.watermark_utc) return null;
    const ms = Date.parse(parsed.watermark_utc);
    if (!Number.isFinite(ms)) return null;
    return parsed;
  } catch (err) {
    console.warn('[clock] failed to read watermark:', err.message || err);
    return null;
  }
}

/**
 * @param {{ watermark_utc: string, trusted_utc?: string|null, source?: string }} data
 */
function saveWatermark(data) {
  const dir = resolveDataDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const payload = {
    watermark_utc: data.watermark_utc,
    trusted_utc: null,
    source: 'local',
    updated_at: new Date().toISOString(),
  };
  const file = watermarkPath();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // best-effort
  }
  return payload;
}

/**
 * @param {string|Date|number|null|undefined} value
 * @returns {number|null} epoch ms
 */
function toMs(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isFinite(t) ? t : null;
  }
  const t = Date.parse(String(value));
  return Number.isFinite(t) ? t : null;
}

/**
 * Expected wall clock from process monotonic elapsed time.
 * @param {number} nowMs
 */
function monotonicExpectedWallMs(nowMs) {
  const elapsedNs = process.hrtime.bigint() - processAnchorMonoNs;
  const elapsedMs = Number(elapsedNs / 1000000n);
  return processAnchorWallMs + elapsedMs;
}

/**
 * Observe the local wall clock against the durable watermark.
 * Internet / CRM Date is ignored — only local time and process monotonic time are used.
 *
 * @param {{
 *   now?: Date|number,
 *   trustedUtc?: string|Date|number|null,
 *   persist?: boolean,
 * }} [options]
 * @returns {{
 *   ok: boolean,
 *   reason: string|null,
 *   skew_ms: number,
 *   local_now: string,
 *   watermark_utc: string|null,
 *   trusted_utc: string|null,
 *   tolerance_ms: number,
 * }}
 */
function observeClock(options = {}) {
  const tolerance = skewToleranceMs();
  const nowMs = toMs(options.now) ?? Date.now();
  const persist = options.persist !== false;
  // trustedUtc is accepted for call-site compatibility but never used for lock decisions.

  const existing = loadWatermark();
  const watermarkMs = existing ? toMs(existing.watermark_utc) : null;

  const monoExpected = monotonicExpectedWallMs(nowMs);

  // Rollback vs durable watermark
  if (watermarkMs != null && nowMs + tolerance < watermarkMs) {
    return {
      ok: false,
      reason: 'clock_rollback',
      skew_ms: nowMs - watermarkMs,
      local_now: new Date(nowMs).toISOString(),
      watermark_utc: existing.watermark_utc,
      trusted_utc: null,
      tolerance_ms: tolerance,
    };
  }

  // Mid-process wall clock jumped backward vs monotonic elapsed time
  if (nowMs + tolerance < monoExpected) {
    return {
      ok: false,
      reason: 'clock_rollback',
      skew_ms: nowMs - monoExpected,
      local_now: new Date(nowMs).toISOString(),
      watermark_utc: existing?.watermark_utc || new Date(monoExpected).toISOString(),
      trusted_utc: null,
      tolerance_ms: tolerance,
    };
  }

  // Advance watermark from local wall time only (never move backward).
  const nextMs = Math.max(watermarkMs ?? nowMs, nowMs);
  const next = {
    watermark_utc: new Date(nextMs).toISOString(),
    trusted_utc: null,
    source: 'local',
  };

  if (persist) {
    saveWatermark(next);
  }

  // If wall clock jumped far forward mid-process (BIOS fixed / NTP step), re-anchor
  // so subsequent monotonic checks stay meaningful.
  if (nowMs > monoExpected + tolerance) {
    processAnchorWallMs = nowMs;
    processAnchorMonoNs = process.hrtime.bigint();
  }

  return {
    ok: true,
    reason: null,
    skew_ms: watermarkMs != null ? nowMs - watermarkMs : 0,
    local_now: new Date(nowMs).toISOString(),
    watermark_utc: next.watermark_utc,
    trusted_utc: null,
    tolerance_ms: tolerance,
  };
}

/** Test helper — reset process monotonic anchors. */
function resetProcessAnchor(nowMs = Date.now()) {
  processAnchorWallMs = nowMs;
  processAnchorMonoNs = process.hrtime.bigint();
}

/** Test helper — clear watermark file. */
function clearWatermark() {
  const file = watermarkPath();
  try {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  } catch {
    // ignore
  }
}

module.exports = {
  observeClock,
  loadWatermark,
  saveWatermark,
  clearWatermark,
  resetProcessAnchor,
  skewToleranceMs,
  watermarkPath,
  toMs,
};
