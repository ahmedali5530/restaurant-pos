'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCoupon } = require('./pricing-extras');

// Coupon start_time / end_time are a time-of-day window. A window whose end is
// earlier than its start (22:00 → 02:00) runs past midnight, like discount schedules.
const coupon = (start_time, end_time) => ({
  id: 'coupon:late',
  code: 'LATE',
  coupon_type: 'order',
  discount_type: 'percent',
  discount_value: 10,
  stackable: true,
  start_time,
  end_time,
});

const ctxAt = (hours, minutes) => ({
  now: new Date(2026, 5, 15, hours, minutes),
  itemsTotal: 100,
  discountAmount: 0,
  blocksCoupon: false,
  redemptionCount: 0,
});

test('same-day window accepts inside and rejects outside', () => {
  const lunch = coupon('12:00', '15:00');
  assert.equal(validateCoupon(lunch, ctxAt(13, 30)).ok, true);
  assert.equal(validateCoupon(lunch, ctxAt(11, 59)).code, 'COUPON_TIME');
  assert.equal(validateCoupon(lunch, ctxAt(15, 1)).code, 'COUPON_TIME');
});

test('overnight window is valid late in the evening and after midnight', () => {
  const late = coupon('22:00', '02:00');
  assert.equal(validateCoupon(late, ctxAt(23, 15)).ok, true);
  assert.equal(validateCoupon(late, ctxAt(0, 30)).ok, true);
  assert.equal(validateCoupon(late, ctxAt(2, 0)).ok, true);
  assert.equal(validateCoupon(late, ctxAt(22, 0)).amount, 10);
});

test('overnight window rejects the daytime gap', () => {
  const late = coupon('22:00', '02:00');
  assert.equal(validateCoupon(late, ctxAt(2, 1)).code, 'COUPON_TIME');
  assert.equal(validateCoupon(late, ctxAt(12, 0)).code, 'COUPON_TIME');
  assert.equal(validateCoupon(late, ctxAt(21, 59)).code, 'COUPON_TIME');
});

test('open-ended windows keep a single bound', () => {
  assert.equal(validateCoupon(coupon('18:00', null), ctxAt(19, 0)).ok, true);
  assert.equal(validateCoupon(coupon('18:00', null), ctxAt(17, 0)).code, 'COUPON_TIME');
  assert.equal(validateCoupon(coupon(null, '10:00'), ctxAt(9, 0)).ok, true);
  assert.equal(validateCoupon(coupon(null, '10:00'), ctxAt(10, 1)).code, 'COUPON_TIME');
});
