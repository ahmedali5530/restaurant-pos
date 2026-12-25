'use strict';

/**
 * Forward customer WhatsApp Web messages to the POS API.
 * The sidecar stays LAN-only: it never exposes a public inbound webhook.
 */

function log(message, extra) {
  if (extra !== undefined) {
    console.log(`[whatsapp] ${message}`, extra);
  } else {
    console.log(`[whatsapp] ${message}`);
  }
}

function errorText(err) {
  if (!err) return 'unknown error';
  if (typeof err === 'string') return err;
  return err.message || String(err);
}

function messageId(message) {
  if (!message || !message.id) return '';
  if (typeof message.id === 'string') return message.id;
  return String(message.id._serialized || message.id.id || '').trim();
}

function isGroupJid(jid) {
  return String(jid || '').endsWith('@g.us');
}

function isStatusJid(jid) {
  const value = String(jid || '');
  return value === 'status@broadcast' || value.endsWith('@broadcast');
}

function digitsFromJid(jid) {
  return String(jid || '')
    .replace(/@c\.us$/i, '')
    .replace(/@s\.whatsapp\.net$/i, '')
    .replace(/@lid$/i, '')
    .replace(/\D/g, '');
}

function inboundPayloadFromMessage(message) {
  if (!message || message.fromMe) return null;
  if (message.isStatus) return null;
  const fromJid = String(message.from || '');
  if (!fromJid || isGroupJid(fromJid) || isStatusJid(fromJid)) return null;
  if (message.author && isGroupJid(fromJid)) return null;
  const body = String(message.body || '').trim();
  if (!body) return null;
  const id = messageId(message);
  if (!id) return null;
  const from = digitsFromJid(fromJid);
  if (!from) return null;
  return { from, body, id, chatId: fromJid };
}

async function resolveInboundPhone(message, payload) {
  const chatId = String((payload && payload.chatId) || (message && message.from) || '');
  if (!chatId.endsWith('@lid')) return payload;
  const client = message && message.client;
  if (!client || typeof client.getContactLidAndPhone !== 'function') return payload;
  try {
    const mapped = await client.getContactLidAndPhone([chatId]);
    const phoneJid = mapped && mapped[0] && mapped[0].pn;
    const phone = digitsFromJid(phoneJid);
    if (phone) return { ...payload, from: phone };
  } catch (err) {
    log('lid phone lookup failed', errorText(err));
  }
  return payload;
}

function isLanApiUrl(value) {
  try {
    const url = new URL(String(value || ''));
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host) return false;
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === 'api') return true;
    if (host.endsWith('.local') || host.endsWith('.lan') || host.endsWith('.localhost')) return true;
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function apiBaseUrl() {
  return String(process.env.POSR_API_URL || 'http://127.0.0.1:3140').trim().replace(/\/$/, '');
}

async function postInboundToApi(payload, fetchImpl = fetch) {
  const base = apiBaseUrl();
  if (!isLanApiUrl(base)) {
    log('skip inbound forward: POSR_API_URL must stay on the LAN', base);
    return { ok: false, skipped: true, reason: 'api_not_lan' };
  }
  const key = String(process.env.WHATSAPP_API_KEY || '').trim();
  if (!key) {
    log('skip inbound forward: WHATSAPP_API_KEY is not set');
    return { ok: false, skipped: true, reason: 'missing_api_key' };
  }
  const response = await fetchImpl(`${base}/notifications/whatsapp/inbound`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: payload.from,
      body: payload.body,
      id: payload.id,
    }),
    redirect: 'error',
  });
  if (!response.ok) {
    const text = await response.text();
    log('inbound forward failed', `${response.status} ${text.slice(0, 200)}`);
    return { ok: false, status: response.status };
  }
  return { ok: true };
}

async function handleInboundMessage(message, fetchImpl = fetch) {
  const payload = inboundPayloadFromMessage(message);
  if (!payload) return { skipped: true };
  try {
    const resolved = await resolveInboundPhone(message, payload);
    return await postInboundToApi(resolved, fetchImpl);
  } catch (err) {
    log('inbound forward failed', errorText(err));
    return { ok: false, error: errorText(err) };
  }
}

module.exports = {
  inboundPayloadFromMessage,
  resolveInboundPhone,
  isLanApiUrl,
  postInboundToApi,
  handleInboundMessage,
  digitsFromJid,
  errorText,
};
