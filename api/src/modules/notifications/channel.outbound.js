'use strict';

/**
 * Channel adapters for customer conversation messages.
 * Order progress (and later other customer notices) call sendConversationMessage.
 * New channels register an adapter instead of teaching order flow about WhatsApp.
 */

const { sendWhatsapp, sendSms } = require('./channel.sender');
const {
  recordOutboundMessage,
  getConversation,
  recordRawId,
} = require('./whatsapp.inbound.store');

const adapters = new Map();

function registerChannelAdapter(channel, adapter) {
  if (!channel || !adapter || typeof adapter.send !== 'function') {
    throw new Error('Channel adapter requires a name and send()');
  }
  adapters.set(String(channel), adapter);
}

async function sendWhatsappConversation({ recipient, body, conversationKey, sessionToken, db }) {
  if (conversationKey) {
    const conversation = await getConversation(conversationKey, db).catch(() => null);
    if (conversation && conversation.blocked) {
      return { skipped: true, reason: 'blocked' };
    }
  }
  const sent = await sendWhatsapp({ to: recipient, body, sessionToken });
  try {
    await recordOutboundMessage({
      phone: recipient,
      body,
      providerMessageId: sent && sent.sid ? sent.sid : undefined,
    }, db);
  } catch {
    // Delivery already succeeded; inbox logging can catch up later.
  }
  return sent;
}

async function sendSmsConversation({ recipient, body }) {
  return sendSms({ to: recipient, body });
}

registerChannelAdapter('whatsapp', { send: sendWhatsappConversation });
registerChannelAdapter('sms', { send: sendSmsConversation });

async function sendConversationMessage({
  channel,
  recipient,
  body,
  conversationKey,
  sessionToken,
  db,
} = {}) {
  const name = String(channel || '').trim();
  const adapter = adapters.get(name);
  if (!adapter) {
    const err = new Error(`No outbound adapter for channel ${name || '(missing)'}`);
    err.statusCode = 400;
    throw err;
  }
  const text = String(body || '').trim();
  if (!text) {
    const err = new Error('Message body is required');
    err.statusCode = 400;
    throw err;
  }
  return adapter.send({
    recipient,
    body: text,
    conversationKey: conversationKey || '',
    sessionToken,
    db,
  });
}

module.exports = {
  registerChannelAdapter,
  sendConversationMessage,
};
