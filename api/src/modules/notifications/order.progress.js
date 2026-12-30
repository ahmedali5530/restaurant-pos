'use strict';

/**
 * Channel-agnostic order-progress milestones and customer copy.
 * Adapters decide how to deliver the rendered text.
 */

const INCOMPLETE_KITCHEN_STATUSES = new Set(['waiting', 'pending', 'in_progress']);

function invoiceOf(order) {
  const display = String(order && (order.invoice_display || order.invoice_number) || '').trim();
  return display || 'your order';
}

function orderTypeName(order) {
  if (!order) return '';
  if (order.order_type && typeof order.order_type === 'object') {
    return String(order.order_type.name || '');
  }
  return String(order.order_type_name || order.orderTypeName || '');
}

function isDeliveryOrder(order) {
  if (/deliver/i.test(orderTypeName(order))) return true;
  const delivery = order && order.delivery && typeof order.delivery === 'object' ? order.delivery : {};
  return Boolean(delivery.address || delivery.phone || delivery.state || delivery.rider);
}

function kitchenReady(kitchenRows = []) {
  const rows = Array.isArray(kitchenRows) ? kitchenRows : [];
  if (!rows.length) return true;
  return !rows.some((row) => INCOMPLETE_KITCHEN_STATUSES.has(String(row && row.status || '')));
}

function sentSetOf(notices = []) {
  const sent = new Set();
  for (const notice of notices) {
    if (notice && (notice.status === 'sent' || notice.status === 'skipped') && notice.milestone) {
      sent.add(String(notice.milestone));
    }
  }
  return sent;
}

function dueMilestones(order, kitchenRows = [], notices = []) {
  if (!order || order.deleted_at) return [];
  const sent = sentSetOf(notices);
  const status = String(order.status || '');
  if (status === 'Cancelled') {
    return sent.has('cancelled') ? [] : ['cancelled'];
  }
  const due = [];
  const accepted = status === 'In Progress' || status === 'Paid';
  if (accepted && !sent.has('accepted')) due.push('accepted');
  if (accepted && kitchenReady(kitchenRows) && !sent.has('ready')) due.push('ready');
  const state = order.delivery && typeof order.delivery === 'object' ? String(order.delivery.state || '') : '';
  if (isDeliveryOrder(order) && state === 'on_the_way' && !sent.has('out_for_delivery')) {
    due.push('out_for_delivery');
  }
  return due;
}

function baselineMilestones(order, kitchenRows = []) {
  const status = String(order && order.status || '');
  const sent = ['placed'];
  if (status === 'Cancelled') {
    sent.push('cancelled');
    return sent;
  }
  if (status === 'In Progress' || status === 'Paid') sent.push('accepted');
  if (status === 'Paid' && kitchenReady(kitchenRows)) sent.push('ready');
  if (status === 'Paid') {
    const state = order.delivery && typeof order.delivery === 'object' ? String(order.delivery.state || '') : '';
    if (state === 'on_the_way' || status === 'Paid') sent.push('out_for_delivery');
  }
  return sent;
}

function renderMilestone(milestone, order) {
  const invoice = invoiceOf(order);
  const delivery = isDeliveryOrder(order);
  if (milestone === 'placed') {
    return String(order && order.status) === 'Pending'
      ? `Order ${invoice} is waiting for the restaurant to accept it.`
      : `Order ${invoice} is being prepared.`;
  }
  if (milestone === 'accepted') {
    return `Order ${invoice} has been accepted and is being prepared.`;
  }
  if (milestone === 'ready') {
    return delivery
      ? `Order ${invoice} is ready and will go out for delivery shortly.`
      : `Order ${invoice} is ready for pickup.`;
  }
  if (milestone === 'out_for_delivery') {
    return `Order ${invoice} is on the way.`;
  }
  if (milestone === 'cancelled') {
    return String(order && order.status) === 'Cancelled' && String(order && order._wasPending)
      ? `Order ${invoice} could not be accepted.`
      : `Order ${invoice} was cancelled.`;
  }
  return '';
}

function cancelledCopy(order, notices = []) {
  const invoice = invoiceOf(order);
  const accepted = sentSetOf(notices).has('accepted')
    || String(order && order.status) === 'In Progress'
    || String(order && order.status) === 'Paid';
  return accepted
    ? `Order ${invoice} was cancelled.`
    : `Order ${invoice} could not be accepted.`;
}

module.exports = {
  INCOMPLETE_KITCHEN_STATUSES,
  invoiceOf,
  isDeliveryOrder,
  kitchenReady,
  sentSetOf,
  dueMilestones,
  baselineMilestones,
  renderMilestone,
  cancelledCopy,
};
