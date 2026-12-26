'use strict';

const { getClient } = require('../../lib/surreal-client');
const { recordRawId, normalizeWhatsappPhone, findConversationByPhone } = require('./whatsapp.inbound.store');
const { baselineMilestones } = require('./order.progress');

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function recordKey(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    if (value.tb && value.id != null) {
      const id = typeof value.id === 'object' && value.id.id != null ? value.id.id : value.id;
      return `${value.tb}:${id}`;
    }
    if (value.id != null) return recordKey(value.id);
    if (typeof value.toString === 'function') {
      const text = value.toString();
      if (text && text !== '[object Object]') return text;
    }
  }
  return String(value).trim();
}

function isUniqueConflict(err) {
  const text = String(err && (err.message || err)).toLowerCase();
  return text.includes('already exists')
    || text.includes('unique')
    || text.includes('duplicate')
    || text.includes('idx_');
}

async function resolveDb(db) {
  return db || getClient();
}

function orderRaw(orderId) {
  return recordRawId(orderId);
}

async function findTarget(orderId, channel, db) {
  const raw = orderRaw(orderId);
  if (!raw || !channel) return null;
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT * FROM order_progress_target WHERE order = type::record('order', $raw) AND channel = $channel LIMIT 1`,
    { raw, channel },
  ));
  return rows[0] || null;
}

async function listTargets(options = {}, db) {
  const client = await resolveDb(db);
  const hours = Math.max(1, Math.min(Number(options.hours) || 48, 168));
  return rowsOf(await client.query(
    `SELECT * FROM order_progress_target WHERE created_at > time::now() - ${hours}h ORDER BY created_at ASC LIMIT 300`,
  ));
}

async function listNotices(orderId, channel, db) {
  const raw = orderRaw(orderId);
  if (!raw) return [];
  const client = await resolveDb(db);
  return rowsOf(await client.query(
    `SELECT * FROM order_progress_notice WHERE order = type::record('order', $raw) AND channel = $channel`,
    { raw, channel },
  ));
}

async function findNotice(orderId, channel, milestone, db) {
  const raw = orderRaw(orderId);
  if (!raw) return null;
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT * FROM order_progress_notice WHERE order = type::record('order', $raw) AND channel = $channel AND milestone = $milestone LIMIT 1`,
    { raw, channel, milestone },
  ));
  return rows[0] || null;
}

async function markNotice({ orderId, channel, milestone, recipient, body, status, error }, db) {
  const raw = orderRaw(orderId);
  if (!raw || !channel || !milestone) return null;
  const client = await resolveDb(db);
  const now = new Date();
  const existing = await findNotice(orderId, channel, milestone, client);
  if (existing) {
    if (existing.status === 'sent' && status !== 'sent') return existing;
    await client.query(`UPDATE $id MERGE $data`, {
      id: existing.id,
      data: {
        recipient: recipient || existing.recipient || undefined,
        body: body || existing.body || undefined,
        status,
        error: error || undefined,
        updated_at: now,
      },
    });
    return { ...existing, status, body: body || existing.body };
  }
  try {
    const created = rowsOf(await client.query(
      `CREATE order_progress_notice SET
        order = type::record('order', $raw),
        milestone = $milestone,
        channel = $channel,
        recipient = $recipient,
        body = $body,
        status = $status,
        error = $error,
        created_at = $now,
        updated_at = $now`,
      {
        raw,
        milestone,
        channel,
        recipient: recipient || null,
        body: body || null,
        status,
        error: error || null,
        now,
      },
    ));
    return created[0] || null;
  } catch (err) {
    if (!isUniqueConflict(err)) throw err;
    return markNotice({ orderId, channel, milestone, recipient, body, status, error }, db);
  }
}

async function registerOrderProgressTarget({
  orderId,
  channel,
  conversationKey,
  recipient,
  alreadySent = [],
}, db) {
  const raw = orderRaw(orderId);
  const dest = String(recipient || '').trim();
  if (!raw || !channel || !dest) return null;
  const client = await resolveDb(db);
  let target = await findTarget(orderId, channel, client);
  if (!target) {
    try {
      const created = rowsOf(await client.query(
        `CREATE order_progress_target SET
          order = type::record('order', $raw),
          channel = $channel,
          conversation_key = $conversationKey,
          recipient = $recipient,
          created_at = $now`,
        {
          raw,
          channel,
          conversationKey: conversationKey || null,
          recipient: dest,
          now: new Date(),
        },
      ));
      target = created[0] || null;
    } catch (err) {
      if (!isUniqueConflict(err)) throw err;
      target = await findTarget(orderId, channel, client);
    }
  }
  for (const milestone of alreadySent) {
    await markNotice({
      orderId,
      channel,
      milestone,
      recipient: dest,
      status: 'sent',
      body: '',
    }, client);
  }
  return target;
}

async function loadOrderSnapshot(orderId, db) {
  const raw = orderRaw(orderId);
  if (!raw) return null;
  const client = await resolveDb(db);
  const orders = rowsOf(await client.query(
    `SELECT id, invoice_number, invoice_display, status, tags, delivery, order_type, customer, items, deleted_at, created_at, updated_at FROM order WHERE id = type::record('order', $raw) LIMIT 1 FETCH order_type`,
    { raw },
  ));
  const order = orders[0];
  if (!order) return null;
  const kitchenRows = rowsOf(await client.query(
    `SELECT id, status, completed_at, order_item FROM order_item_kitchen WHERE order_item.order = type::record('order', $raw)`,
    { raw },
  ));
  return { order, kitchenRows };
}

async function findWhatsappConversationForOrder(order, db) {
  const client = await resolveDb(db);
  const raw = orderRaw(order && order.id);
  if (raw) {
    const byLast = rowsOf(await client.query(
      `SELECT * FROM whatsapp_conversation WHERE last_order = type::record('order', $raw) LIMIT 1`,
      { raw },
    ));
    if (byLast[0]) return byLast[0];
  }
  const customerRaw = recordRawId(order && order.customer && (order.customer.id || order.customer));
  if (customerRaw) {
    const byCustomer = rowsOf(await client.query(
      `SELECT * FROM whatsapp_conversation WHERE customer = type::record('customer', $raw) ORDER BY last_message_at DESC LIMIT 1`,
      { raw: customerRaw },
    ));
    if (byCustomer[0]) return byCustomer[0];
  }
  const phone = normalizeWhatsappPhone(
    (order && order.customer && order.customer.phone)
    || (order && order.delivery && order.delivery.phone)
    || '',
  );
  if (phone) {
    const byPhone = await findConversationByPhone(phone, client);
    if (byPhone) return byPhone;
  }
  return null;
}

async function backfillWhatsappTargets(db) {
  const client = await resolveDb(db);
  const orders = rowsOf(await client.query(
    `SELECT id, status, tags, customer, delivery, order_type, created_at FROM order WHERE deleted_at = none AND tags CONTAINS 'WhatsApp' AND created_at > time::now() - 48h ORDER BY created_at ASC LIMIT 200 FETCH customer, order_type`,
  ));
  let linked = 0;
  for (const order of orders) {
    const existing = await findTarget(order.id, 'whatsapp', client);
    if (existing) continue;
    const conversation = await findWhatsappConversationForOrder(order, client);
    const recipient = normalizeWhatsappPhone(conversation && conversation.phone);
    if (!recipient) continue;
    const snapshot = await loadOrderSnapshot(order.id, client);
    await registerOrderProgressTarget({
      orderId: order.id,
      channel: 'whatsapp',
      conversationKey: conversation && conversation.id ? recordKey(conversation.id) : '',
      recipient,
      alreadySent: baselineMilestones(snapshot ? snapshot.order : order, snapshot ? snapshot.kitchenRows : []),
    }, client);
    linked += 1;
  }
  return linked;
}

module.exports = {
  findTarget,
  listTargets,
  listNotices,
  markNotice,
  registerOrderProgressTarget,
  loadOrderSnapshot,
  findWhatsappConversationForOrder,
  backfillWhatsappTargets,
  recordKey,
};
