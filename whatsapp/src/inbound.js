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
  const from = fromJid.replace(/@c\.us$/i, '').replace(/@s\.whatsapp\.net$/i, '');
  if (!from) return null;
  return { from, body, id };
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
    return await postInboundToApi(payload, fetchImpl);
  } catch (err) {
    log('inbound forward failed', err.message);
    return { ok: false, error: err.message };
  }
}

module.exports = {
  inboundPayloadFromMessage,
  isLanApiUrl,
  postInboundToApi,
  handleInboundMessage,
};
