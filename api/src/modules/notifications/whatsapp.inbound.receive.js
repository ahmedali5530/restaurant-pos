'use strict';

/**
 * Shared inbound receive path for the active WhatsApp provider.
 *
 * Auto-reply (later) should hook here:
 *   const result = await receiveInboundText({ provider, from, body, id, customerName });
 *   if (result.stored) {
 *     // send the greeting/menu/hours/help reply, then recordOutboundMessage
 *   }
 *
 * Duplicate provider ids and ignored messages return stored: false so a reply
 * is never sent twice for the same inbound event.
 */

const { getChannelTransportConfig } = require('./channel.store');
const {
  normalizeWhatsappPhone,
  findMessageByProviderId,
  recordInboundMessage,
} = require('./whatsapp.inbound.store');

const INBOUND_PROVIDERS = new Set(['web', 'meta', 'twilio']);

function skipped(reason, extra = {}) {
  return { skipped: true, stored: false, duplicate: reason === 'duplicate', reason, ...extra };
}

async function receiveInboundText(input = {}, deps = {}) {
  const getConfig = deps.getChannelTransportConfig || getChannelTransportConfig;
  const findById = deps.findMessageByProviderId || findMessageByProviderId;
  const record = deps.recordInboundMessage || recordInboundMessage;
  const db = deps.db;

  const config = await getConfig('whatsapp');
  if (!config || !config.configured) {
    return skipped('unconfigured');
  }
  if (!INBOUND_PROVIDERS.has(config.provider)) {
    return skipped('send_only_provider');
  }

  const provider = String(input.provider || '').trim();
  if (provider && provider !== config.provider) {
    return skipped('inactive_provider');
  }

  const from = String(input.from || '').trim();
  if (!from || !normalizeWhatsappPhone(from)) {
    return skipped('empty_sender');
  }

  const body = String(input.body ?? '').trim();
  if (!body) {
    return skipped('empty_body');
  }

  const providerMessageId = String(input.id || input.providerMessageId || '').trim();
  if (providerMessageId) {
    const existing = await findById(providerMessageId, db);
    if (existing) {
      return skipped('duplicate', { message: existing });
    }
  }

  const stored = await record({
    phone: from,
    body,
    providerMessageId,
    customerName: input.customerName,
  }, db);

  if (stored && stored.duplicate) {
    return skipped('duplicate', {
      conversation: stored.conversation,
      message: stored.message,
    });
  }

  return {
    skipped: false,
    stored: true,
    duplicate: false,
    conversation: stored.conversation,
    message: stored.message,
    phone: stored.conversation && stored.conversation.phone,
    body,
  };
}

module.exports = {
  INBOUND_PROVIDERS,
  receiveInboundText,
};
