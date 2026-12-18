'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mapOrderToDelivery, getOrderDeliveryTime } = require('./order-mapping');

// 14:30 UTC is 19:30 in Asia/Karachi (UTC+5, no DST) and 09:30 in New York (EST in January).
const DELIVERY_AT = '2026-01-17T14:30:00.000Z';

const deliveryOrder = {
  invoice_number: 7,
  created_at: '2026-01-17T14:00:00.000Z',
  items: [{ quantity: 1, price: 10, item: { name: 'Burger' } }],
  tax_amount: 0,
  service_charge_amount: 0,
  tip_amount: 0,
  delivery: { deliveryTime: DELIVERY_AT, address: '1 Main St' },
};

test('delivery time is shown in the configured receipt timezone', () => {
  assert.equal(
    getOrderDeliveryTime(deliveryOrder, { timezone: 'Asia/Karachi' }),
    '07:30 PM',
  );
  assert.equal(
    getOrderDeliveryTime(deliveryOrder, { timezone: 'America/New_York' }),
    '09:30 AM',
  );
  assert.equal(getOrderDeliveryTime(deliveryOrder, { timezone: 'UTC' }), '02:30 PM');
});

test('delivery slip uses the same timezone for the delivery time as for the order date', () => {
  const bill = mapOrderToDelivery(deliveryOrder, { timezone: 'Asia/Karachi' });
  assert.equal(bill.date, '2026-01-17 07:00 PM');
  assert.equal(bill.deliveryTime, '07:30 PM');
});

test('delivery time keeps 12-hour formatting around midnight and noon', () => {
  const order = (iso) => ({ delivery: { deliveryTime: iso } });
  assert.equal(getOrderDeliveryTime(order('2026-01-17T00:05:00Z'), { timezone: 'UTC' }), '12:05 AM');
  assert.equal(getOrderDeliveryTime(order('2026-01-17T12:00:00Z'), { timezone: 'UTC' }), '12:00 PM');
  assert.equal(getOrderDeliveryTime(order('2026-01-17T23:59:00Z'), { timezone: 'UTC' }), '11:59 PM');
});

test('delivery time special values and unparseable input are unchanged', () => {
  const order = (deliveryTime) => ({ delivery: { deliveryTime } });
  assert.equal(getOrderDeliveryTime(order('now'), { timezone: 'Asia/Karachi' }), 'ASAP');
  assert.equal(getOrderDeliveryTime(order('asap'), { timezone: 'Asia/Karachi' }), 'ASAP');
  assert.equal(getOrderDeliveryTime(order(undefined), { timezone: 'Asia/Karachi' }), '');
  assert.equal(getOrderDeliveryTime(order('tomorrow'), { timezone: 'Asia/Karachi' }), 'tomorrow');
  assert.equal(getOrderDeliveryTime({}, { timezone: 'Asia/Karachi' }), '');
});
