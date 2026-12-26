'use strict';

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  LIVE_KINDS,
  fingerprint,
  reorderLevel,
  liveThreshold,
  liveWindowMinutes,
  liveRunKey,
} = require('./live-ops');

test('live catalog covers the autonomous operations', () => {
  assert.deepEqual(LIVE_KINDS, [
    'sync_conflicts',
    'purchase_reorder',
    'stock_availability',
    'excessive_staff_actions',
    'anomaly_detection',
  ]);
});

test('fingerprint is stable regardless of order', () => {
  assert.equal(fingerprint(['b', 'a']), fingerprint(['a', 'b']));
});

test('reorder level matches location record ids', () => {
  const item = { reorder_levels: { 'inventory_location:kitchen': 4, bar: 2 } };
  assert.equal(reorderLevel(item, 'inventory_location:kitchen'), 4);
  assert.equal(reorderLevel(item, 'bar'), 2);
  assert.equal(reorderLevel(item, 'inventory_location:store'), 0);
});

test('live defaults and run keys stay stable', () => {
  assert.equal(liveThreshold({}), 5);
  assert.equal(liveWindowMinutes({ live_window_minutes: 15 }), 15);
  assert.equal(
    liveRunKey({ live_kind: 'sync_conflicts' }, { fingerprint: 'op-1' }),
    'live:sync_conflicts:op-1',
  );
});
