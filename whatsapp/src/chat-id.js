'use strict';

function digitsOnly(value) {
  return String(value || '')
    .trim()
    .replace(/^whatsapp:/i, '')
    .replace(/[\s()-]/g, '')
    .replace(/^\+/, '')
    .replace(/@.+$/, '')
    .replace(/\D/g, '');
}

function serializedWid(wid) {
  if (!wid) return '';
  if (typeof wid === 'string') return wid;
  return String(wid._serialized || wid.$1 || '').trim();
}

async function resolveChatId(to, client) {
  const raw = String(to || '').trim();
  if (!raw) return '';
  if (raw.includes('@')) return raw;
  const digits = digitsOnly(raw);
  if (!digits) return '';

  if (client && typeof client.getNumberId === 'function') {
    try {
      const serialized = serializedWid(await client.getNumberId(digits));
      if (serialized) return serialized;
    } catch {
      // Fall through to LID / @c.us guesses.
    }
  }

  if (digits.length >= 14 && client && typeof client.getContactLidAndPhone === 'function') {
    try {
      const mapped = await client.getContactLidAndPhone([`${digits}@lid`]);
      const row = mapped && mapped[0];
      if (row && row.lid) return row.lid;
      if (row && row.pn) return row.pn;
    } catch {
      // Fall through to the LID suffix guess.
    }
  }

  if (digits.length >= 14) return `${digits}@lid`;
  return `${digits}@c.us`;
}

module.exports = {
  digitsOnly,
  resolveChatId,
};
