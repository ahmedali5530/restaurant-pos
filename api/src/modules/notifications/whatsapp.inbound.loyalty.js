'use strict';

/**
 * WhatsApp POINTS and RESERVE commands.
 *
 * Tokens stay whole-message and case-insensitive, matching MENU.
 * RESERVE creates a pending booking for staff to confirm.
 */

const { getClient } = require('../../lib/surreal-client');
const { normalizeWhatsappPhone, matchCustomerByPhone, recordRawId } = require('./whatsapp.inbound.store');
const {
  loadConversationState,
  saveConversationState,
} = require('./whatsapp.inbound.order');

const YES = new Set(['yes', 'y', 'yeah', 'yep', 'ok', 'okay', 'sure', '1']);
const RESERVE_KINDS = new Set(['reserve_party', 'reserve_when', 'reserve_name', 'reserve_confirm']);

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function recordRaw(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    if (value.id != null && value.tb) {
      const id = typeof value.id === 'object' && value.id.id != null ? value.id.id : value.id;
      return String(id);
    }
    if (value.id != null) return recordRaw(value.id);
    if (typeof value.toString === 'function') {
      const text = value.toString();
      if (text && text !== '[object Object]') return recordRaw(text);
    }
  }
  const text = String(value).trim();
  return text.includes(':') ? text.split(':').slice(1).join(':') : text;
}

function loyaltyCommandOf(body) {
  const token = String(body || '')
    .trim()
    .toLowerCase()
    .replace(/^[/#]+/, '')
    .replace(/[.!?]+$/g, '');
  if (token === 'points') return 'points';
  if (token === 'reserve' || token === 'reservation') return 'reserve';
  if (token === 'cancel') return 'cancel';
  return '';
}

function isReservePending(pending) {
  return Boolean(pending && RESERVE_KINDS.has(String(pending.kind || '')));
}

function restaurantTimezone() {
  return String(process.env.APP_TIMEZONE || process.env.VITE_APP_TIMEZONE || 'Asia/Karachi').trim() || 'Asia/Karachi';
}

function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = (type) => parts.find((part) => part.type === type)?.value;
  return {
    year: Number(read('year')),
    month: Number(read('month')),
    day: Number(read('day')),
    hour: Number(read('hour')),
    minute: Number(read('minute')),
  };
}

function wallTimeToIso(year, month, day, hour, minute, timeZone = restaurantTimezone()) {
  let utc = Date.UTC(year, month - 1, day, hour, minute, 0);
  for (let i = 0; i < 3; i += 1) {
    const shown = zonedParts(new Date(utc), timeZone);
    const shownUtc = Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute, 0);
    const wantedUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
    utc += wantedUtc - shownUtc;
  }
  const check = zonedParts(new Date(utc), timeZone);
  if (check.year !== year || check.month !== month || check.day !== day || check.hour !== hour || check.minute !== minute) {
    return '';
  }
  return new Date(utc).toISOString();
}

function parseReservationWhen(text, timeZone = restaurantTimezone()) {
  const match = String(text || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return '';
  return wallTimeToIso(year, month, day, hour, minute, timeZone);
}

function formatReservationWhen(iso, timeZone = restaurantTimezone()) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return String(iso || '');
  const parts = zonedParts(date, timeZone);
  const pad = (value) => String(value).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`;
}

function parsePartySize(text) {
  const match = String(text || '').trim().match(/^(\d{1,2})$/);
  if (!match) return 0;
  const size = Number(match[1]);
  return size >= 1 && size <= 30 ? size : 0;
}

async function resolveDb(db) {
  return db || getClient();
}

async function loadLoyaltyCustomer({ conversation, phone }, db) {
  const client = await resolveDb(db);
  let customerId = conversation && conversation.customer
    ? recordRaw(conversation.customer.id || conversation.customer)
    : '';
  if (!customerId) {
    const matched = await matchCustomerByPhone(phone, client);
    customerId = matched ? recordRaw(matched.id) : '';
  }
  if (!customerId) return null;
  const rows = rowsOf(await client.query(
    `SELECT id, name, phone, card_number, points FROM customer WHERE id = type::record('customer', $raw) LIMIT 1`,
    { raw: customerId },
  ));
  return rows[0] || null;
}

async function createWhatsappReservation(row, db) {
  const client = await resolveDb(db);
  const customerRaw = recordRaw(row.customer);
  const created = rowsOf(await client.query(
    `CREATE reservation SET
      name = $name,
      phone = $phone,
      party_size = $party_size,
      starts_at = <datetime>$starts_at,
      duration_minutes = 90,
      status = 'pending',
      source = 'whatsapp',
      customer = IF $customer THEN type::record('customer', $customer) ELSE NONE END,
      created_at = time::now(),
      updated_at = time::now()`,
    {
      name: row.name,
      phone: row.phone || null,
      party_size: row.party_size,
      starts_at: row.starts_at,
      customer: customerRaw || null,
    },
  ));
  return created[0] || null;
}

function pointsReply(customer) {
  if (!customer) {
    return 'No loyalty account was found for this number.';
  }
  const name = String(customer.name || 'Guest').trim() || 'Guest';
  const card = String(customer.card_number || '').trim() || '—';
  const points = Number(customer.points);
  const balance = Number.isFinite(points) ? points : 0;
  return `${name}\nCard ${card}\nPoints ${balance}`;
}

function reserveSummary(pending) {
  const when = pending.starts_at ? formatReservationWhen(pending.starts_at) : '';
  const name = String(pending.name || '').trim();
  return `Party of ${pending.party_size} on ${when}${name ? ` for ${name}` : ''}.`;
}

async function handleLoyaltyMessage({ body, conversation, phone }, deps = {}) {
  const conversationId = conversation && conversation.id;
  const loadState = deps.loadConversationState || loadConversationState;
  const saveState = deps.saveConversationState || saveConversationState;
  const loadCustomer = deps.loadLoyaltyCustomer || loadLoyaltyCustomer;
  const createReservation = deps.createWhatsappReservation || createWhatsappReservation;
  const state = conversationId ? await loadState(conversationId, deps.db) : { cart: [], pending: null };
  const cart = Array.isArray(state.cart) ? state.cart : [];
  let pending = state.pending;
  const command = loyaltyCommandOf(body);
  const token = String(body || '').trim();

  const persist = async (nextPending) => {
    pending = nextPending;
    if (conversationId) {
      await saveState(conversationId, { cart, pending, last_order: state.last_order }, deps.db);
    }
  };

  if (command === 'points') {
    const customer = await loadCustomer({ conversation, phone }, deps.db);
    return { handled: true, kind: 'points', text: pointsReply(customer) };
  }

  if (command === 'cancel' && isReservePending(pending)) {
    await persist(null);
    return { handled: true, kind: 'reserve_cancel', text: 'Reservation request cancelled. Reply RESERVE to start again.' };
  }

  if (command === 'reserve') {
    await persist({ kind: 'reserve_party' });
    return {
      handled: true,
      kind: 'reserve',
      text: 'How many guests? Reply with a number, for example 4. Reply CANCEL to stop.',
    };
  }

  if (!isReservePending(pending)) {
    return { handled: false };
  }

  if (pending.kind === 'reserve_party') {
    const partySize = parsePartySize(token);
    if (!partySize) {
      return { handled: true, kind: 'reserve', text: 'Please reply with the party size as a number from 1 to 30.' };
    }
    await persist({ kind: 'reserve_when', party_size: partySize });
    return {
      handled: true,
      kind: 'reserve',
      text: `Party of ${partySize}. Reply with the date and time as YYYY-MM-DD HH:mm, for example 2026-12-31 19:00.`,
    };
  }

  if (pending.kind === 'reserve_when') {
    const startsAt = parseReservationWhen(token, deps.timezone || restaurantTimezone());
    if (!startsAt) {
      return { handled: true, kind: 'reserve', text: 'Please reply with the date and time as YYYY-MM-DD HH:mm.' };
    }
    const customer = await loadCustomer({ conversation, phone }, deps.db);
    const knownName = String((customer && customer.name) || (conversation && conversation.customer_name) || '').trim();
    if (knownName) {
      const next = {
        kind: 'reserve_confirm',
        party_size: pending.party_size,
        starts_at: startsAt,
        name: knownName,
        customer: customer ? customer.id : null,
      };
      await persist(next);
      return {
        handled: true,
        kind: 'reserve',
        text: `${reserveSummary(next)} Reply YES to send this request, or CANCEL to stop.`,
      };
    }
    await persist({
      kind: 'reserve_name',
      party_size: pending.party_size,
      starts_at: startsAt,
    });
    return { handled: true, kind: 'reserve', text: 'What name should we put on the booking?' };
  }

  if (pending.kind === 'reserve_name') {
    const name = token.replace(/\s+/g, ' ').trim();
    if (name.length < 2) {
      return { handled: true, kind: 'reserve', text: 'Please reply with the name for the booking.' };
    }
    const next = { ...pending, kind: 'reserve_confirm', name };
    await persist(next);
    return {
      handled: true,
      kind: 'reserve',
      text: `${reserveSummary(next)} Reply YES to send this request, or CANCEL to stop.`,
    };
  }

  if (pending.kind === 'reserve_confirm') {
    if (!YES.has(token.toLowerCase())) {
      return { handled: true, kind: 'reserve', text: `${reserveSummary(pending)} Reply YES to send this request, or CANCEL to stop.` };
    }
    const customer = pending.customer
      ? pending.customer
      : (await loadCustomer({ conversation, phone }, deps.db))?.id || null;
    await createReservation({
      customer,
      name: pending.name,
      phone: normalizeWhatsappPhone(phone),
      party_size: pending.party_size,
      starts_at: pending.starts_at,
    }, deps.db);
    await persist(null);
    return {
      handled: true,
      kind: 'reserve',
      text: 'Your reservation request is pending staff confirmation. We will message you when it is confirmed or cancelled.',
    };
  }

  return { handled: false };
}

module.exports = {
  loyaltyCommandOf,
  isReservePending,
  parseReservationWhen,
  formatReservationWhen,
  parsePartySize,
  pointsReply,
  handleLoyaltyMessage,
  loadLoyaltyCustomer,
  createWhatsappReservation,
  restaurantTimezone,
  recordRawId,
};
