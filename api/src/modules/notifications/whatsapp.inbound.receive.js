'use strict';

/**
 * Shared inbound receive path for the active WhatsApp provider.
 *
 * After a newly stored message, auto-reply runs here when result.stored is true.
 * Duplicate provider ids and ignored messages return stored: false so a reply
 * is never sent twice for the same inbound event. Outbound echoes never store.
 */

const { getChannelTransportConfig } = require('./channel.store');
const {
  normalizeWhatsappPhone,
  findMessageByProviderId,
  recordInboundMessage,
} = require('./whatsapp.inbound.store');
const { maybeAutoReplySafe } = require('./whatsapp.inbound.autoreply');
const { prepareInboundVoice } = require('./whatsapp.voice');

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

  let body = String(input.body ?? '').trim();
  let fromVoice = false;
  let voiceFailed = false;
  const hasAudio = Boolean(input.audioBase64 || input.mediaId || input.mediaUrl);
  if (body === '[voice]' && !hasAudio) {
    fromVoice = true;
    voiceFailed = true;
  } else if (!body && hasAudio) {
    const prepare = deps.prepareInboundVoice || prepareInboundVoice;
    const voice = await prepare(input, { ...deps, config });
    fromVoice = true;
    if (voice && voice.ok && voice.text) {
      body = `[voice] ${voice.text}`;
    } else {
      voiceFailed = true;
      body = '[voice]';
    }
  }
  if (/^\[voice\]/i.test(body)) fromVoice = true;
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

  const storedResult = {
    skipped: false,
    stored: true,
    duplicate: false,
    conversation: stored.conversation,
    message: stored.message,
    phone: stored.conversation && stored.conversation.phone,
    body,
    fromVoice,
    voiceFailed,
  };

  const reply = deps.maybeAutoReply
    ? await deps.maybeAutoReply(storedResult, { ...deps, db, config })
    : await maybeAutoReplySafe(storedResult, { ...deps, db, config });

  return {
    ...storedResult,
    reply,
  };
}

module.exports = {
  INBOUND_PROVIDERS,
  receiveInboundText,
};
