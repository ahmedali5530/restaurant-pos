'use strict';

const { getPublicSmtpConfig, saveSmtpConfig } = require('./smtp.store');
const { sendMail } = require('./mailer');
const { getPublicTwilioConfig, saveTwilioConfig } = require('./twilio.store');
const { getPublicChannelConfig, saveChannelConfig } = require('./channel.store');
const { sendSms, sendWhatsapp, whatsappGatewayRequest } = require('./channel.sender');
const { getChannelTransportConfig } = require('./channel.store');
const { requireModule, sessionHasAnyModule } = require('./permissions');
const { extractBearer } = require('../../lib/session-auth.middleware');
const {
  listConversations,
  getConversation,
  listMessages,
  listConversationOrders,
  recordOutboundMessage,
  markConversationRead,
  setConversationBlocked,
  setConversationTaken,
  attachConversationCustomer,
} = require('./whatsapp.inbound.store');
const { getClient } = require('../../lib/surreal-client');

function denyUnless(okModules) {
  return async (req, res) => {
    if (!(await sessionHasAnyModule(req, okModules))) {
      res.status(req.posSession ? 403 : 401).json({ ok: false, error: req.posSession ? 'Permission denied' : 'Unauthorized' });
      return false;
    }
    return true;
  };
}

const canReadConfig = denyUnless(['integrations.configuration', 'admin.automation_rules']);
const canWriteWhatsappInbox = denyUnless(['loyalty.whatsapp']);
const canReadWhatsappInbox = denyUnless([
  'loyalty.whatsapp',
  'integrations.configuration',
  'admin.automation_rules',
]);

async function getChannel(channel, req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    res.json(await getPublicChannelConfig(channel));
  } catch (err) {
    next(err);
  }
}

async function putChannel(channel, req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    res.json(await saveChannelConfig(channel, req.body || {}));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function testChannel(channel, req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const to = String(req.body?.to || '').trim();
    if (!to) {
      return res.status(400).json({ ok: false, error: 'to is required' });
    }
    if (channel === 'email') {
      const result = await sendMail({
        to: [to],
        subject: 'POSR SMTP test',
        text: 'This is a test message from POSR notification email.',
      });
      if (result.failed.length) {
        return res.status(502).json({ ok: false, error: result.failed[0].error, ...result });
      }
      return res.json({ ok: true, ...result });
    }
    const send = channel === 'whatsapp' ? sendWhatsapp : sendSms;
    const result = await send({
      to,
      body: channel === 'whatsapp'
        ? 'This is a test WhatsApp message from POSR.'
        : 'This is a test SMS from POSR.',
      sessionToken: extractBearer(req),
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function getSmtp(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    res.json(await getPublicSmtpConfig());
  } catch (err) {
    next(err);
  }
}

async function putSmtp(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const body = req.body || {};
    if (!String(body.host || '').trim() || !String(body.from || '').trim()) {
      return res.status(400).json({ ok: false, error: 'host and from are required' });
    }
    res.json(await saveSmtpConfig(body));
  } catch (err) {
    next(err);
  }
}

async function testSmtp(req, res, next) {
  return testChannel('email', req, res, next);
}

async function getTwilio(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    res.json(await getPublicTwilioConfig());
  } catch (err) {
    next(err);
  }
}

async function putTwilio(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const body = req.body || {};
    if (!String(body.accountSid || '').trim()) {
      return res.status(400).json({ ok: false, error: 'accountSid is required' });
    }
    res.json(await saveTwilioConfig(body));
  } catch (err) {
    next(err);
  }
}

async function testTwilio(req, res, next) {
  const channel = String(req.body?.channel || 'sms').trim() === 'whatsapp' ? 'whatsapp' : 'sms';
  req.body = { ...(req.body || {}), channel };
  return testChannel(channel, req, res, next);
}

async function requireWebGateway() {
  const config = await getChannelTransportConfig('whatsapp');
  if (config.provider !== 'web') {
    const err = new Error('WhatsApp Web gateway is not the active provider');
    err.statusCode = 400;
    throw err;
  }
  if (!config.configured) {
    const err = new Error('WhatsApp is not configured');
    err.statusCode = 400;
    throw err;
  }
  return config;
}

async function getWhatsappSession(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session', { sessionToken: extractBearer(req) }));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function getWhatsappQr(req, res, next) {
  try {
    if (!(await canReadConfig(req, res))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session/qr', { sessionToken: extractBearer(req) }));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function startWhatsappSession(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session/start', {
      method: 'POST',
      body: {},
      sessionToken: extractBearer(req),
    }));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

async function logoutWhatsappSession(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'integrations.save_configuration'))) return;
    const config = await requireWebGateway();
    res.json(await whatsappGatewayRequest(config, '/session/logout', {
      method: 'POST',
      body: {},
      sessionToken: extractBearer(req),
    }));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode).json({ ok: false, error: err.message });
      return;
    }
    next(err);
  }
}

function jsonId(id) {
  if (id == null) return '';
  if (typeof id === 'object') {
    if (id.id != null && (id.tb || id.table)) {
      const table = id.tb || id.table;
      const inner = typeof id.id === 'object' && id.id.id != null ? id.id.id : id.id;
      return `${table}:${inner}`;
    }
    if (typeof id.toString === 'function') {
      const text = id.toString();
      if (text && text !== '[object Object]') return text;
    }
  }
  return String(id);
}

function jsonDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  if (typeof value.toISOString === 'function') return value.toISOString();
  return String(value);
}

function publicConversation(row) {
  if (!row) return null;
  const customer = row.customer && typeof row.customer === 'object' && row.customer.id
    ? row.customer.id
    : row.customer;
  return {
    id: jsonId(row.id),
    phone: String(row.phone || ''),
    customer: customer ? jsonId(customer) : null,
    customer_name: row.customer_name ? String(row.customer_name) : null,
    last_message_at: jsonDate(row.last_message_at),
    last_preview: String(row.last_preview || ''),
    created_at: jsonDate(row.created_at),
    unread_count: Number.isFinite(Number(row.unread_count)) ? Math.max(0, Math.floor(Number(row.unread_count))) : 0,
    last_read_at: jsonDate(row.last_read_at),
    blocked: Boolean(row.blocked),
    agent_taken: Boolean(row.agent_taken),
    taken_by: row.taken_by ? String(row.taken_by) : null,
    taken_at: jsonDate(row.taken_at),
    cart: Array.isArray(row.cart) ? row.cart.map((line) => ({
      name: String(line && line.name || ''),
      quantity: Number(line && line.quantity || 1),
      sizeName: line && line.sizeName ? String(line.sizeName) : '',
      unitPrice: Number(line && line.unitPrice || 0),
    })) : [],
  };
}

function publicConversationOrder(row) {
  if (!row) return null;
  const items = Array.isArray(row.items) ? row.items : [];
  return {
    id: jsonId(row.id),
    invoice_number: row.invoice_number != null ? Number(row.invoice_number) : null,
    invoice_display: row.invoice_display ? String(row.invoice_display) : (row.invoice_number != null ? String(row.invoice_number) : ''),
    status: row.status ? String(row.status) : '',
    created_at: jsonDate(row.created_at),
    order_type: row.order_type && typeof row.order_type === 'object'
      ? String(row.order_type.name || '')
      : '',
    items: items.map((line) => ({
      name: line && line.item && line.item.name ? String(line.item.name) : String(line && line.name || 'Item'),
      quantity: Number(line && line.quantity || 1),
    })),
  };
}

function sessionUserRawId(req) {
  const sub = req.posSession && req.posSession.sub;
  if (!sub) return '';
  const text = String(sub);
  return text.includes(':') ? text.split(':').pop() : text;
}

async function sessionStaffName(req, fallback) {
  const fromBody = String(fallback || '').trim();
  const raw = sessionUserRawId(req);
  if (raw) {
    try {
      const db = await getClient();
      const result = await db.query(
        `SELECT first_name, last_name, login FROM ONLY type::record('user', $id)`,
        { id: raw },
      );
      const row = Array.isArray(result) ? result[0] : result;
      const name = [row && row.first_name, row && row.last_name].filter(Boolean).join(' ').trim();
      if (name) return name;
      if (row && row.login) return String(row.login);
    } catch {
      // Fall through to the client-supplied name.
    }
  }
  return fromBody || 'Staff';
}

function handleConversationError(err, res, next) {
  if (err && err.statusCode) {
    res.status(err.statusCode).json({ ok: false, error: err.message });
    return;
  }
  next(err);
}

function publicMessage(row) {
  if (!row) return null;
  return {
    id: jsonId(row.id),
    conversation: jsonId(row.conversation),
    direction: row.direction === 'out' ? 'out' : 'in',
    body: String(row.body || ''),
    provider_message_id: row.provider_message_id ? String(row.provider_message_id) : null,
    created_at: jsonDate(row.created_at),
  };
}

function conversationParam(req) {
  return String(req.params?.id || '').trim();
}

async function listWhatsappConversations(req, res, next) {
  try {
    if (!(await canReadWhatsappInbox(req, res))) return;
    const conversations = await listConversations({ limit: req.query?.limit });
    res.json({ conversations: conversations.map(publicConversation) });
  } catch (err) {
    next(err);
  }
}

async function getWhatsappConversation(req, res, next) {
  try {
    if (!(await canReadWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    const conversation = await getConversation(id);
    if (!conversation) {
      return res.status(404).json({ ok: false, error: 'Conversation not found' });
    }
    res.json({ conversation: publicConversation(conversation) });
  } catch (err) {
    next(err);
  }
}

async function listWhatsappMessages(req, res, next) {
  try {
    if (!(await canReadWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    const conversation = await getConversation(id);
    if (!conversation) {
      return res.status(404).json({ ok: false, error: 'Conversation not found' });
    }
    const messages = await listMessages(id, { limit: req.query?.limit });
    const orders = await listConversationOrders(conversation, { limit: 8 });
    res.json({
      conversation: publicConversation(conversation),
      messages: messages.map(publicMessage),
      orders: orders.map(publicConversationOrder),
    });
  } catch (err) {
    next(err);
  }
}

async function markWhatsappConversationRead(req, res, next) {
  try {
    if (!(await canWriteWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    const conversation = await markConversationRead(id);
    res.json({ ok: true, conversation: publicConversation(conversation) });
  } catch (err) {
    handleConversationError(err, res, next);
  }
}

async function takeWhatsappConversation(req, res, next) {
  try {
    if (!(await canWriteWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    const taken = req.body?.taken !== false;
    const conversation = await setConversationTaken(id, {
      taken,
      takenBy: taken ? await sessionStaffName(req, req.body?.takenBy) : null,
    });
    res.json({ ok: true, conversation: publicConversation(conversation) });
  } catch (err) {
    handleConversationError(err, res, next);
  }
}

async function blockWhatsappConversation(req, res, next) {
  try {
    if (!(await canWriteWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    if (typeof req.body?.blocked !== 'boolean') {
      return res.status(400).json({ ok: false, error: 'blocked is required' });
    }
    const conversation = await setConversationBlocked(id, req.body.blocked);
    res.json({ ok: true, conversation: publicConversation(conversation) });
  } catch (err) {
    handleConversationError(err, res, next);
  }
}

async function attachWhatsappConversationCustomer(req, res, next) {
  try {
    if (!(await canWriteWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    const customerId = String(req.body?.customer || req.body?.customerId || '').trim();
    if (!customerId) {
      return res.status(400).json({ ok: false, error: 'customer is required' });
    }
    const conversation = await attachConversationCustomer(id, customerId);
    res.json({ ok: true, conversation: publicConversation(conversation) });
  } catch (err) {
    handleConversationError(err, res, next);
  }
}

async function replyWhatsappConversation(req, res, next) {
  try {
    if (!(await canWriteWhatsappInbox(req, res))) return;
    const id = conversationParam(req);
    if (!id) {
      return res.status(400).json({ ok: false, error: 'Conversation id is required' });
    }
    const body = String(req.body?.body || '').trim();
    if (!body) {
      return res.status(400).json({ ok: false, error: 'body is required' });
    }
    if (body.length > 1600) {
      return res.status(400).json({ ok: false, error: 'body is too long' });
    }
    const conversation = await getConversation(id);
    if (!conversation) {
      return res.status(404).json({ ok: false, error: 'Conversation not found' });
    }
    if (conversation.blocked) {
      return res.status(409).json({ ok: false, error: 'Conversation is blocked' });
    }
    if (!conversation.agent_taken) {
      return res.status(409).json({ ok: false, error: 'Take the conversation before replying' });
    }
    const sent = await sendWhatsapp({
      to: conversation.phone,
      body,
      sessionToken: extractBearer(req),
    });
    try {
      await recordOutboundMessage({
        phone: conversation.phone,
        body,
        providerMessageId: sent && sent.sid ? sent.sid : undefined,
      });
    } catch {
      // The WhatsApp send already succeeded; keep the reply usable.
    }
    const nextConversation = await getConversation(id);
    const messages = await listMessages(id, { limit: req.query?.limit });
    res.json({
      ok: true,
      conversation: publicConversation(nextConversation),
      messages: messages.map(publicMessage),
    });
  } catch (err) {
    handleConversationError(err, res, next);
  }
}

async function sendEmail(req, res, next) {
  try {
    if (!(await requireModule(req, res, 'admin.automation_rules.run'))) return;
    const to = Array.isArray(req.body?.to) ? req.body.to : [];
    const subject = String(req.body?.subject || '').trim();
    const text = String(req.body?.text || '');
    if (!to.length || !subject) {
      return res.status(400).json({ ok: false, error: 'to and subject are required' });
    }
    const result = await sendMail({ to, subject, text });
    res.json({ ok: result.failed.length === 0, ...result });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSmtp,
  putSmtp,
  testSmtp,
  sendEmail,
  getTwilio,
  putTwilio,
  testTwilio,
  getEmail: (req, res, next) => getChannel('email', req, res, next),
  putEmail: (req, res, next) => putChannel('email', req, res, next),
  testEmail: (req, res, next) => testChannel('email', req, res, next),
  getSms: (req, res, next) => getChannel('sms', req, res, next),
  putSms: (req, res, next) => putChannel('sms', req, res, next),
  testSms: (req, res, next) => testChannel('sms', req, res, next),
  getWhatsapp: async (req, res, next) => {
    try {
      if (!(await canReadWhatsappInbox(req, res))) return;
      res.json(await getPublicChannelConfig('whatsapp'));
    } catch (err) {
      next(err);
    }
  },
  putWhatsapp: (req, res, next) => putChannel('whatsapp', req, res, next),
  testWhatsapp: (req, res, next) => testChannel('whatsapp', req, res, next),
  getWhatsappSession,
  getWhatsappQr,
  startWhatsappSession,
  logoutWhatsappSession,
  listWhatsappConversations,
  getWhatsappConversation,
  listWhatsappMessages,
  markWhatsappConversationRead,
  takeWhatsappConversation,
  blockWhatsappConversation,
  attachWhatsappConversationCustomer,
  replyWhatsappConversation,
};
