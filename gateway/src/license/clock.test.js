'use strict';

const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let tempDir;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'posr-clock-'));
  process.env.LICENSE_DATA_DIR = tempDir;
  process.env.LICENSE_CLOCK_SKEW_TOLERANCE_MS = String(5 * 60 * 1000);
  // Reload module so it picks up LICENSE_DATA_DIR (store.resolveDataDir reads env each call,
  // but reset anchors via exported helper).
  delete require.cache[require.resolve('./clock')];
  delete require.cache[require.resolve('./store')];
});

afterEach(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
  delete process.env.LICENSE_DATA_DIR;
  delete process.env.LICENSE_CLOCK_SKEW_TOLERANCE_MS;
});

function clock() {
  return require('./clock');
}

test('seeds watermark on first observe', () => {
  const { observeClock, loadWatermark, resetProcessAnchor } = clock();
  const now = new Date('2026-11-28T12:00:00Z');
  resetProcessAnchor(now.getTime());
  const result = observeClock({ now });
  assert.equal(result.ok, true);
  assert.equal(result.watermark_utc, '2026-11-28T12:00:00.000Z');
  assert.equal(loadWatermark().watermark_utc, '2026-11-28T12:00:00.000Z');
});

test('advances watermark forward only', () => {
  const { observeClock, loadWatermark, resetProcessAnchor } = clock();
  const t1 = new Date('2026-11-28T12:00:00Z');
  resetProcessAnchor(t1.getTime());
  observeClock({ now: t1 });
  const t2 = new Date('2026-11-28T18:00:00Z');
  resetProcessAnchor(t2.getTime());
  const result = observeClock({ now: t2 });
  assert.equal(result.ok, true);
  assert.equal(loadWatermark().watermark_utc, '2026-11-28T18:00:00.000Z');
});

test('detects rollback behind watermark beyond tolerance', () => {
  const { observeClock, resetProcessAnchor } = clock();
  const t1 = new Date('2026-11-28T12:00:00Z');
  resetProcessAnchor(t1.getTime());
  observeClock({ now: t1 });

  const rolled = new Date('2026-11-20T12:00:00Z');
  resetProcessAnchor(rolled.getTime());
  const result = observeClock({ now: rolled });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'clock_rollback');
  assert.ok(result.skew_ms < 0);
});

test('allows small NTP jitter within tolerance', () => {
  const { observeClock, resetProcessAnchor } = clock();
  const t1 = new Date('2026-11-28T12:00:00Z');
  resetProcessAnchor(t1.getTime());
  observeClock({ now: t1 });

  // 2 minutes behind — within skew tolerance
  const slightlyBehind = new Date(t1.getTime() - 2 * 60 * 1000);
  resetProcessAnchor(slightlyBehind.getTime());
  const result = observeClock({ now: slightlyBehind });
  assert.equal(result.ok, true);
});

test('ignores CRM/server Date and stays local-only', () => {
  const { observeClock, loadWatermark, resetProcessAnchor } = clock();
  const local = new Date('2026-11-28T12:00:00Z');
  resetProcessAnchor(local.getTime());
  // Hours ahead of local — must not lock or raise watermark
  const server = new Date('2026-11-28T18:00:00Z');
  const result = observeClock({ now: local, trustedUtc: server });
  assert.equal(result.ok, true);
  assert.equal(result.reason, null);
  assert.equal(loadWatermark().watermark_utc, '2026-11-28T12:00:00.000Z');
  assert.equal(loadWatermark().source, 'local');
  assert.equal(loadWatermark().trusted_utc, null);
});

test('default skew tolerance is 30 minutes when env unset', () => {
  delete process.env.LICENSE_CLOCK_SKEW_TOLERANCE_MS;
  delete require.cache[require.resolve('./clock')];
  const { skewToleranceMs } = require('./clock');
  assert.equal(skewToleranceMs(), 30 * 60 * 1000);
});

test('empty or zero env skew does not collapse tolerance to 0ms', () => {
  process.env.LICENSE_CLOCK_SKEW_TOLERANCE_MS = '';
  delete require.cache[require.resolve('./clock')];
  assert.equal(require('./clock').skewToleranceMs(), 30 * 60 * 1000);

  process.env.LICENSE_CLOCK_SKEW_TOLERANCE_MS = '0';
  delete require.cache[require.resolve('./clock')];
  assert.equal(require('./clock').skewToleranceMs(), 30 * 60 * 1000);
});
