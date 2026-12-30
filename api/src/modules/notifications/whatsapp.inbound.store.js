'use strict';

/**
 * Persist WhatsApp conversations and messages for inbound adapters.
 *
 * Later adapters should:
 *   1. Ignore empty senders / unconfigured WhatsApp themselves.
 *   2. Call findMessageByProviderId(id) and skip when a row already exists.
 *   3. Call recordInboundMessage({ phone, body, providerMessageId, customerName }).
 *   4. After a successful outbound sendWhatsapp, call recordOutboundMessage(...).
 *
 * Duplicate provider ids return { duplicate: true } and do not insert again.
 * A customer row is attached when a normalized phone matches; chats still
 * store without a customer.
 */

const { getClient } = require('../../lib/surreal-client');

const PREVIEW_LIMIT = 160;
const PHONE_SUFFIX_MIN = 7;
const DEFAULT_LIST_LIMIT = 100;

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function httpError(message, statusCode) {
  return Object.assign(new Error(message), { statusCode });
}

function normalizeWhatsappPhone(value) {
  return String(value || '')
    .trim()
    .replace(/^whatsapp:/i, '')
    .replace(/[\s()-]/g, '')
    .replace(/^\+/, '')
    .replace(/\D/g, '');
}

function phoneKeys(value) {
  const digits = normalizeWhatsappPhone(value);
  return {
    digits,
    stripped: digits.replace(/^0+/, ''),
  };
}

function phonesMatch(left, right) {
  const a = phoneKeys(left);
  const b = phoneKeys(right);
  if (!a.digits || !b.digits) return false;
  if (a.digits === b.digits || (a.stripped && a.stripped === b.stripped)) return true;
  if (a.stripped.length >= PHONE_SUFFIX_MIN && b.stripped.length >= PHONE_SUFFIX_MIN) {
    return a.stripped.endsWith(b.stripped) || b.stripped.endsWith(a.stripped);
  }
  return false;
}

function previewOf(body) {
  const text = String(body || '').replace(/\s+/g, ' ').trim();
  if (text.length <= PREVIEW_LIMIT) return text;
  return text.slice(0, PREVIEW_LIMIT);
}

function recordRawId(id) {
  if (id == null) return '';
  if (typeof id === 'object') {
    if (id.id != null) {
      const inner = typeof id.id === 'object' && id.id.id != null ? id.id.id : id.id;
      return String(inner);
    }
    if (typeof id.toString === 'function') {
      const text = id.toString();
      if (text && text !== '[object Object]') {
        return text.includes(':') ? text.split(':').slice(1).join(':') : text;
      }
    }
  }
  const value = String(id).trim();
  if (!value) return '';
  return value.includes(':') ? value.split(':').slice(1).join(':') : value;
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

function omitEmpty(data) {
  const next = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) next[key] = value;
  }
  return next;
}

async function findMessageByProviderId(providerMessageId, db) {
  const id = String(providerMessageId || '').trim();
  if (!id) return null;
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT * FROM whatsapp_message WHERE provider_message_id = $id LIMIT 1 FETCH conversation`,
    { id },
  ));
  return rows[0] || null;
}

async function findConversationByPhone(phone, db) {
  const normalized = normalizeWhatsappPhone(phone);
  if (!normalized) return null;
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT * FROM whatsapp_conversation WHERE phone = $phone LIMIT 1 FETCH customer`,
    { phone: normalized },
  ));
  return rows[0] || null;
}

async function matchCustomerByPhone(phone, db) {
  const normalized = normalizeWhatsappPhone(phone);
  if (!normalized) return null;
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT id, name, phone FROM customer WHERE phone != NONE`,
  ));
  const exact = rows.find((row) => normalizeWhatsappPhone(row.phone) === normalized);
  if (exact) return exact;
  return rows.find((row) => phonesMatch(normalized, row.phone)) || null;
}

async function loadConversation(id, db) {
  const raw = recordRawId(id);
  if (!raw) return null;
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT * FROM whatsapp_conversation WHERE id = type::record('whatsapp_conversation', $raw) LIMIT 1 FETCH customer`,
    { raw },
  ));
  return rows[0] || null;
}

function unreadCountOf(row) {
  const count = Number(row && row.unread_count);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

async function upsertConversation({ phone, body, customerName, now, direction }, db) {
  const client = await resolveDb(db);
  const customer = await matchCustomerByPhone(phone, client);
  const existing = await findConversationByPhone(phone, client);
  const matchedName = customer && String(customer.name || '').trim();
  const profileName = String(customerName || '').trim();
  const nextName = matchedName || profileName || (existing && existing.customer_name) || null;
  const preview = previewOf(body);
  const inbound = direction === 'in';

  if (!existing) {
    const created = rowsOf(await client.query(
      `CREATE whatsapp_conversation CONTENT $data`,
      {
        data: omitEmpty({
          phone,
          customer: customer ? customer.id : undefined,
          customer_name: nextName,
          last_message_at: now,
          last_preview: preview,
          created_at: now,
          unread_count: inbound ? 1 : 0,
          blocked: false,
          agent_taken: false,
        }),
      },
    ));
    return created[0];
  }

  const merge = {
    last_message_at: now,
    last_preview: preview,
  };
  if (inbound) merge.unread_count = unreadCountOf(existing) + 1;
  if (nextName) merge.customer_name = nextName;
  if (customer?.id && !existing.customer) merge.customer = customer.id;
  await client.query(`UPDATE $id MERGE $data`, { id: existing.id, data: merge });
  return { ...existing, ...merge, customer: merge.customer || existing.customer };
}

async function insertMessage({ conversation, direction, body, providerMessageId, now }, db) {
  const client = await resolveDb(db);
  const created = rowsOf(await client.query(
    `CREATE whatsapp_message CONTENT $data`,
    {
      data: omitEmpty({
        conversation: conversation.id,
        direction,
        body: String(body || ''),
        provider_message_id: providerMessageId || undefined,
        created_at: now,
      }),
    },
  ));
  return created[0];
}

async function recordDirectionalMessage(direction, input = {}, db) {
  const phone = normalizeWhatsappPhone(input.phone);
  const body = String(input.body ?? '');
  const providerMessageId = String(input.providerMessageId || input.id || '').trim();
  if (!phone) throw httpError('Phone is required', 400);

  if (providerMessageId) {
    const existing = await findMessageByProviderId(providerMessageId, db);
    if (existing) {
      const conversation = existing.conversation && typeof existing.conversation === 'object'
        ? existing.conversation
        : await loadConversation(existing.conversation, db);
      return { duplicate: true, conversation, message: existing };
    }
  }

  const now = input.createdAt instanceof Date ? input.createdAt : new Date();
  const conversation = await upsertConversation({
    phone,
    body,
    customerName: input.customerName,
    now,
    direction,
  }, db);

  try {
    const message = await insertMessage({
      conversation,
      direction,
      body,
      providerMessageId,
      now,
    }, db);
    return { duplicate: false, conversation, message };
  } catch (err) {
    if (providerMessageId && isUniqueConflict(err)) {
      const existing = await findMessageByProviderId(providerMessageId, db);
      if (existing) {
        const conv = existing.conversation && typeof existing.conversation === 'object'
          ? existing.conversation
          : conversation;
        return { duplicate: true, conversation: conv, message: existing };
      }
    }
    throw err;
  }
}

async function recordInboundMessage(input = {}, db) {
  return recordDirectionalMessage('in', input, db);
}

async function recordOutboundMessage(input = {}, db) {
  return recordDirectionalMessage('out', input, db);
}

async function listConversations(options = {}, db) {
  const client = await resolveDb(db);
  const limit = Math.max(1, Math.min(Number(options.limit) || DEFAULT_LIST_LIMIT, 500));
  return rowsOf(await client.query(
    `SELECT * FROM whatsapp_conversation ORDER BY last_message_at DESC LIMIT $limit FETCH customer`,
    { limit },
  ));
}

async function getConversation(id, db) {
  return loadConversation(id, db);
}

async function listConversationOrders(conversation, options = {}, db) {
  if (!conversation) return [];
  const client = await resolveDb(db);
  const limit = Math.max(1, Math.min(20, Number(options.limit) || 8));
  const customerId = conversation.customer
    ? recordRawId(conversation.customer.id || conversation.customer)
    : '';
  let rows = [];
  if (customerId) {
    rows = rowsOf(await client.query(
      `SELECT id, invoice_number, invoice_display, status, created_at, order_type, items, tags FROM order WHERE customer = type::record('customer', $raw) AND deleted_at = none ORDER BY created_at DESC LIMIT $limit FETCH order_type, items, items.item`,
      { raw: customerId, limit },
    ));
  }
  if (!rows.length && conversation.last_order) {
    const lastId = recordRawId(conversation.last_order.id || conversation.last_order);
    if (lastId) {
      rows = rowsOf(await client.query(
        `SELECT id, invoice_number, invoice_display, status, created_at, order_type, items, tags FROM order WHERE id = type::record('order', $raw) LIMIT 1 FETCH order_type, items, items.item`,
        { raw: lastId },
      ));
    }
  }
  return rows;
}

async function listMessages(conversationId, options = {}, db) {
  const raw = recordRawId(conversationId);
  if (!raw) return [];
  const client = await resolveDb(db);
  const limit = Math.max(1, Math.min(Number(options.limit) || 200, 1000));
  return rowsOf(await client.query(
    `SELECT * FROM whatsapp_message WHERE conversation = type::record('whatsapp_conversation', $raw) ORDER BY created_at ASC LIMIT $limit`,
    { raw, limit },
  ));
}

async function requireConversation(id, db) {
  const conversation = await loadConversation(id, db);
  if (!conversation) throw httpError('Conversation not found', 404);
  return conversation;
}

async function mergeConversation(id, data, db) {
  const conversation = await requireConversation(id, db);
  const client = await resolveDb(db);
  await client.query(`UPDATE $id MERGE $data`, { id: conversation.id, data });
  return loadConversation(id, client);
}

async function markConversationRead(id, db) {
  return mergeConversation(id, {
    unread_count: 0,
    last_read_at: new Date(),
  }, db);
}

async function setConversationBlocked(id, blocked, db) {
  return mergeConversation(id, { blocked: Boolean(blocked) }, db);
}

async function setConversationTaken(id, { taken, takenBy } = {}, db) {
  const now = new Date();
  if (taken) {
    return mergeConversation(id, {
      agent_taken: true,
      taken_by: String(takenBy || '').trim() || 'Staff',
      taken_at: now,
    }, db);
  }
  return mergeConversation(id, {
    agent_taken: false,
    taken_by: null,
    taken_at: null,
  }, db);
}

async function attachConversationCustomer(id, customerId, db) {
  const rawCustomer = recordRawId(customerId);
  if (!rawCustomer) throw httpError('Customer id is required', 400);
  const client = await resolveDb(db);
  const customers = rowsOf(await client.query(
    `SELECT id, name, phone FROM customer WHERE id = type::record('customer', $raw) LIMIT 1`,
    { raw: rawCustomer },
  ));
  const customer = customers[0];
  if (!customer) throw httpError('Customer not found', 404);
  const name = String(customer.name || '').trim() || null;
  return mergeConversation(id, {
    customer: customer.id,
    customer_name: name,
  }, db);
}

module.exports = {
  normalizeWhatsappPhone,
  phonesMatch,
  previewOf,
  findMessageByProviderId,
  findConversationByPhone,
  matchCustomerByPhone,
  recordInboundMessage,
  recordOutboundMessage,
  listConversations,
  getConversation,
  listMessages,
  listConversationOrders,
  recordRawId,
  markConversationRead,
  setConversationBlocked,
  setConversationTaken,
  attachConversationCustomer,
  unreadCountOf,
};
