'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isEligibleForAuto } = require('./pricing-extras');

// Schedule dates are saved as `YYYY-MM-DD` (src/lib/discount-engine/schedule-dates.ts)
// and must mean that calendar day in the gateway's local time zone.
function inTimeZone(tz, fn) {
  const previous = process.env.TZ;
  process.env.TZ = tz;
  try {
    fn();
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
}

const oneDayPromo = {
  id: 'discount:day',
  name: 'One day',
  application_mode: 'automatic',
  value_type: 'percent',
  value: 10,
  is_active: true,
  schedules: [{ start_date: '2026-06-15', end_date: '2026-06-15' }],
};

const ctxAt = (now) => ({ now, itemsTotal: 100, lines: [] });

for (const tz of ['America/New_York', 'UTC', 'Asia/Karachi']) {
  test(`a one-day schedule covers exactly that local day (${tz})`, () => {
    inTimeZone(tz, () => {
      assert.equal(isEligibleForAuto(oneDayPromo, ctxAt(new Date(2026, 5, 14, 22, 0))), false);
      assert.equal(isEligibleForAuto(oneDayPromo, ctxAt(new Date(2026, 5, 15, 0, 0))), true);
      assert.equal(isEligibleForAuto(oneDayPromo, ctxAt(new Date(2026, 5, 15, 12, 0))), true);
      assert.equal(isEligibleForAuto(oneDayPromo, ctxAt(new Date(2026, 5, 15, 23, 59))), true);
      assert.equal(isEligibleForAuto(oneDayPromo, ctxAt(new Date(2026, 5, 16, 0, 0))), false);
    });
  });
}

test('full timestamps in schedule dates are still accepted', () => {
  const promo = {
    ...oneDayPromo,
    schedules: [{ start_date: '2026-06-15T00:00:00.000Z', end_date: '2026-06-20T00:00:00.000Z' }],
  };
  inTimeZone('UTC', () => {
    assert.equal(isEligibleForAuto(promo, ctxAt(new Date(Date.UTC(2026, 5, 17, 12)))), true);
    assert.equal(isEligibleForAuto(promo, ctxAt(new Date(Date.UTC(2026, 5, 21, 12)))), false);
  });
});
