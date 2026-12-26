'use strict';

/**
 * Order progress milestones stay channel-agnostic and only fire once.
 *
 *   bun test src/modules/notifications/order.progress.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  dueMilestones,
  kitchenReady,
  renderMilestone,
  cancelledCopy,
  baselineMilestones,
  isDeliveryOrder,
} = require('./order.progress');
const { notifyTarget } = require('./order.progress.worker');

const takeaway = {
  invoice_number: 68025,
  status: 'Pending',
  order_type: { name: 'Take Away' },
};

const delivery = {
  invoice_number: 68024,
  status: 'In Progress',
  order_type: { name: 'Delivery' },
  delivery: { address: '1 Main', state: 'accepted' },
};

test('pending orders wait for accept and are not treated as ready', () => {
  assert.deepEqual(dueMilestones(takeaway, [], [{ milestone: 'placed', status: 'sent' }]), []);
});

test('accepted takeaway notifies accept, then ready when kitchen is done', () => {
  const accepted = { ...takeaway, status: 'In Progress' };
  assert.deepEqual(
    dueMilestones(accepted, [{ status: 'pending' }], [{ milestone: 'placed', status: 'sent' }]),
    ['accepted'],
  );
  assert.deepEqual(
    dueMilestones(accepted, [{ status: 'completed' }], [
      { milestone: 'placed', status: 'sent' },
      { milestone: 'accepted', status: 'sent' },
    ]),
    ['ready'],
  );
});

test('delivery orders also notify when the rider leaves', () => {
  const out = { ...delivery, delivery: { ...delivery.delivery, state: 'on_the_way' } };
  assert.equal(isDeliveryOrder(out), true);
  assert.deepEqual(
    dueMilestones(out, [{ status: 'completed' }], [
      { milestone: 'placed', status: 'sent' },
      { milestone: 'accepted', status: 'sent' },
      { milestone: 'ready', status: 'sent' },
    ]),
    ['out_for_delivery'],
  );
});

test('cancelled orders only send the cancel milestone', () => {
  assert.deepEqual(
    dueMilestones({ ...takeaway, status: 'Cancelled' }, [{ status: 'pending' }], [
      { milestone: 'placed', status: 'sent' },
    ]),
    ['cancelled'],
  );
  assert.match(cancelledCopy({ ...takeaway, status: 'Cancelled' }, []), /could not be accepted/);
  assert.match(
    cancelledCopy({ ...takeaway, status: 'Cancelled' }, [{ milestone: 'accepted', status: 'sent' }]),
    /was cancelled/,
  );
});

test('kitchen is ready only when every stage is finished', () => {
  assert.equal(kitchenReady([]), true);
  assert.equal(kitchenReady([{ status: 'waiting' }]), false);
  assert.equal(kitchenReady([{ status: 'completed' }, { status: 'in_progress' }]), false);
  assert.equal(kitchenReady([{ status: 'completed' }]), true);
});

test('baseline for an open in-progress ticket leaves ready unsent', () => {
  assert.deepEqual(
    baselineMilestones({ ...takeaway, status: 'In Progress' }, [{ status: 'pending' }]),
    ['placed', 'accepted'],
  );
  assert.deepEqual(
    baselineMilestones({ ...takeaway, status: 'Paid' }, [{ status: 'completed' }]),
    ['placed', 'accepted', 'ready', 'out_for_delivery'],
  );
});

test('copy stays short and uses the invoice number', () => {
  assert.equal(renderMilestone('accepted', takeaway), 'Order 68025 has been accepted and is being prepared.');
  assert.equal(renderMilestone('ready', takeaway), 'Order 68025 is ready for pickup.');
  assert.equal(renderMilestone('ready', delivery), 'Order 68024 is ready and will go out for delivery shortly.');
  assert.equal(renderMilestone('out_for_delivery', delivery), 'Order 68024 is on the way.');
});

test('notifier sends due milestones through the channel adapter once', async () => {
  const notices = [{ milestone: 'placed', status: 'sent' }];
  const sent = [];
  const result = await notifyTarget({
    order: 'order:1',
    channel: 'telegram',
    recipient: 'chat-9',
    conversation_key: 'telegram:9',
  }, {
    loadOrderSnapshot: async () => ({
      order: { ...takeaway, status: 'In Progress' },
      kitchenRows: [{ status: 'completed' }],
    }),
    listNotices: async () => notices,
    markNotice: async (row) => {
      notices.push({ milestone: row.milestone, status: row.status });
    },
    sendConversationMessage: async (payload) => {
      sent.push(payload);
      return { sid: '1' };
    },
  });
  assert.equal(result.sent, 2);
  assert.deepEqual(sent.map((row) => row.channel), ['telegram', 'telegram']);
  assert.match(sent[0].body, /accepted/);
  assert.match(sent[1].body, /ready for pickup/);
});
