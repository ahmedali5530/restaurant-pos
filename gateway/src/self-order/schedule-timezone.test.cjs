'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isEligibleForAuto, validateCoupon } = require('./pricing-extras');

// Discount schedules and coupon windows are restaurant wall-clock times. The
// gateway container runs in UTC, so they must be read in `settings.timezone`.
process.env.TZ = 'UTC';

const happyHour = {
  id: 'discount:happy',
  name: 'Happy hour',
  application_mode: 'automatic',
  value_type: 'percent',
  value: 10,
  schedules: [{ days_of_week: [1], start_time: '17:00', end_time: '19:00' }],
};

const discountCtx = (iso, timezone) => ({
  now: new Date(iso),
  timezone,
  itemsTotal: 50,
  lines: [],
});

const coupon = {
  id: 'coupon:late',
  code: 'LATE',
  coupon_type: 'order',
  discount_type: 'percent',
  discount_value: 10,
  stackable: true,
  valid_days: ['tue'],
  start_time: '00:00',
  end_time: '02:00',
};

const couponCtx = (iso, timezone) => ({
  now: new Date(iso),
  timezone,
  itemsTotal: 100,
  discountAmount: 0,
  blocksCoupon: false,
  redemptionCount: 0,
});

test('discount schedule uses the restaurant time zone', () => {
  // 12:30 UTC Monday is 17:30 Monday in Karachi (UTC+5).
  assert.equal(isEligibleForAuto(happyHour, discountCtx('2026-06-15T12:30:00Z', 'Asia/Karachi')), true);
  // 17:30 UTC Monday is 22:30 in Karachi, after the window.
  assert.equal(isEligibleForAuto(happyHour, discountCtx('2026-06-15T17:30:00Z', 'Asia/Karachi')), false);
});

test('coupon day and time use the restaurant time zone', () => {
  // 12:30 UTC Monday is 00:30 Tuesday in Auckland (UTC+12 in June).
  const ok = validateCoupon(coupon, couponCtx('2026-06-15T12:30:00Z', 'Pacific/Auckland'));
  assert.equal(ok.ok, true);
  assert.equal(ok.amount, 10);
  // 15:30 UTC Monday is 03:30 Tuesday in Auckland, after the window.
  assert.equal(validateCoupon(coupon, couponCtx('2026-06-15T15:30:00Z', 'Pacific/Auckland')).code, 'COUPON_TIME');
});

test('without a time zone the local clock is used', () => {
  assert.equal(isEligibleForAuto(happyHour, discountCtx('2026-06-15T17:30:00Z')), true);
  assert.equal(validateCoupon(coupon, couponCtx('2026-06-16T00:30:00Z')).ok, true);
});
