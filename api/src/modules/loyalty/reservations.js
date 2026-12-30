'use strict';

const { getClient } = require('../../lib/surreal-client');
const { sessionHasAnyModule } = require('../notifications/permissions');
const { sendConversationMessage } = require('../notifications/channel.outbound');
const { findConversationByPhone, normalizeWhatsappPhone } = require('../notifications/whatsapp.inbound.store');

const rows = (result) => {
  const first = Array.isArray(result) ? result[0] : undefined;
  return Array.isArray(first) ? first : [];
};

const first = (result) => rows(result)[0];

function formatWhen(value) {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return '';
  const timeZone = String(process.env.APP_TIMEZONE || process.env.VITE_APP_TIMEZONE || 'Asia/Karachi').trim() || 'Asia/Karachi';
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
  return `${read('year')}-${read('month')}-${read('day')} ${read('hour')}:${read('minute')}`;
}

async function notifyReservation(req, res, next) {
  try {
    if (!(await sessionHasAnyModule(req, ['loyalty', 'loyalty.reservations', 'loyalty.reservations.update']))) {
      return res.status(req.posSession ? 403 : 401).json({ ok: false, error: req.posSession ? 'Permission denied' : 'Unauthorized' });
    }
    const status = String(req.body && req.body.status || '').trim();
    if (status !== 'confirmed' && status !== 'cancelled') {
      return res.status(400).json({ ok: false, error: 'Status must be confirmed or cancelled' });
    }
    const db = await getClient();
    const reservationId = String(req.params.id || '');
    const recordId = reservationId.includes(':') ? reservationId : `reservation:${reservationId}`;
    const reservation = first(await db.query(`SELECT * FROM type::record($id)`, { id: recordId }));
    if (!reservation) {
      return res.status(404).json({ ok: false, error: 'Reservation not found' });
    }
    if (String(reservation.source || '') !== 'whatsapp') {
      return res.json({ ok: true, skipped: true, reason: 'not_whatsapp' });
    }
    const phone = normalizeWhatsappPhone(reservation.phone);
    if (!phone) {
      return res.json({ ok: true, skipped: true, reason: 'no_phone' });
    }
    const conversation = await findConversationByPhone(phone, db);
    if (!conversation) {
      return res.json({ ok: true, skipped: true, reason: 'no_conversation' });
    }
    const when = formatWhen(reservation.starts_at);
    const party = Number(reservation.party_size) || 0;
    const body = status === 'confirmed'
      ? `Your reservation for ${party} on ${when} is confirmed.`
      : `Your reservation request for ${party} on ${when} was cancelled.`;
    await sendConversationMessage({
      channel: 'whatsapp',
      recipient: phone,
      body,
      conversationKey: conversation.id ? String(conversation.id) : '',
      db,
    });
    return res.json({ ok: true, sent: true });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  notifyReservation,
};
