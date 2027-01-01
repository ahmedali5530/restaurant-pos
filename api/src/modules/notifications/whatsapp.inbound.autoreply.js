'use strict';

/**
 * Auto-reply after a newly stored inbound WhatsApp message.
 *
 * First match wins:
 *   1. First hello → personalized greeting, last order, and REPEAT prompt
 *   2. menu → compact live catalog from active menu_item / category
 *   3. hours → saved hoursText
 *   4. cart / confirm / cancel / repeat / modify, or a matched dish and size
 *   5. help or anything else → saved helpText
 *
 * Skip when inbound auto-reply is off, the inbound result was not stored,
 * the sender is our own number (outbound echo), the chat is blocked or taken
 * by staff, or the phone is rate-limited.
 */

const { getClient } = require('../../lib/surreal-client');
const logger = require('../../lib/logger');
const { getChannelTransportConfig } = require('./channel.store');
const { sendWhatsapp } = require('./channel.sender');
const {
  normalizeWhatsappPhone,
  phonesMatch,
  listMessages,
  recordOutboundMessage,
  getConversation,
} = require('./whatsapp.inbound.store');
const {
  ORDER_HINT,
  handleOrderMessage,
  greetingFor,
  loadGuestProfile,
  loadConversationState,
  loadOrderCatalog,
  matchItems,
  commandOfOrder,
} = require('./whatsapp.inbound.order');
const { handleLoyaltyMessage, loyaltyCommandOf, isReservePending } = require('./whatsapp.inbound.loyalty');
const { loadWhatsappCatalog, formatMenuLine } = require('./whatsapp.catalog');
const { recommendIntentOf, loadBestsellerReply } = require('./whatsapp.bestsellers');
const { VOICE_FAIL_REPLY, synthesizeSpeech } = require('./whatsapp.voice');
const { sendWhatsappVoice } = require('./channel.sender');
const { rewriteSpokenOrder } = require('./whatsapp.speech');
const { interpretVoiceOrder } = require('./whatsapp.voice.interpret');

// Twilio WhatsApp bodies are sliced at 1600; Meta allows 4096. Use the tighter cap.
const WHATSAPP_TEXT_LIMIT = 1600;
const GREETING_PROMPT = 'Reply MENU, BEST SELLERS, HOURS, HELP, REPEAT, POINTS, RESERVE, or a dish name';
const DEFAULT_GREETING = 'Thanks for messaging us.';
const DEFAULT_HOURS = 'Hours are not listed yet. Reply HELP for more.';
const DEFAULT_HELP = 'Reply MENU for the catalog, BEST SELLERS for popular dishes, a dish name to order, CART to review, REPEAT for your last order, POINTS for your loyalty balance, RESERVE to request a table, or HOURS for opening times.';
const EMPTY_MENU = 'The menu is empty right now.';
const CATALOG_ITEM_LIMIT = 500;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_WINDOW = 20;
const RATE_MIN_INTERVAL_MS = 500;

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function recordKey(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    if (value.tb && value.id != null) {
      const id = typeof value.id === 'object' && value.id.id != null ? value.id.id : value.id;
      return `${value.tb}:${id}`;
    }
    if (value.id != null) return recordKey(value.id);
    if (typeof value.toString === 'function') {
      const text = value.toString();
      if (text && text !== '[object Object]') return text;
    }
  }
  return String(value).trim();
}

function savedText(value, fallback) {
  const text = String(value || '').trim();
  return text || fallback;
}

function capWhatsappText(value, limit = WHATSAPP_TEXT_LIMIT) {
  const text = String(value || '').trim();
  if (text.length <= limit) return text;
  const sliced = text.slice(0, Math.max(0, limit - 1));
  const breakAt = Math.max(sliced.lastIndexOf('\n'), sliced.lastIndexOf(' '));
  const head = (breakAt >= Math.floor(limit * 0.6) ? sliced.slice(0, breakAt) : sliced).trimEnd();
  return `${head}…`;
}

function stripVoicePrefix(body) {
  return String(body || '').replace(/^\[voice\]\s*/i, '').trim();
}

function catalogItemsOf(catalog) {
  if (Array.isArray(catalog)) return catalog;
  if (catalog && Array.isArray(catalog.items)) return catalog.items;
  return [];
}

function sharesDishWord(body, item) {
  const query = String(body || '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 4 && token !== 'piece' && token !== 'pieces');
  const name = String(item && item.name || '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 4);
  return query.some((token) => name.includes(token));
}

function needsKashifRewrite(body, { items = [], pending = null } = {}) {
  const command = commandOf(body);
  if (command) return false;
  if (recommendIntentOf(body)) return false;
  if (loyaltyCommandOf(body)) return false;
  if (commandOfOrder(body)) return false;
  const token = String(body || '').trim();
  if (pending && pending.kind === 'choose_item' && /^\d+$/.test(token)) return false;
  if (pending && pending.kind === 'choose_extra' && /^\d+$/.test(token)) return false;
  if (pending && (pending.kind === 'upsell' || pending.kind === 'repeat') && /^(yes|no)$/i.test(token)) return false;
  const matches = matchItems(body, items);
  if (matches.length === 1 && sharesDishWord(body, matches[0])) return false;
  if (pending && pending.kind === 'choose_size' && matches.length === 0) {
    return !/size|small|medium|large|family|party/i.test(token);
  }
  return true;
}

async function prepareVoiceBody(result, { pending, deps, usingMocks }) {
  let body = rewriteSpokenOrder(result.body, pending);
  if (!result.fromVoice || result.voiceFailed) return body;
  const loadCatalog = deps.loadOrderCatalog || (usingMocks ? null : loadOrderCatalog);
  let items = [];
  if (loadCatalog) {
    try {
      items = catalogItemsOf(await loadCatalog(deps.db));
    } catch {
      items = [];
    }
  }
  if (!needsKashifRewrite(body, { items, pending })) return body;
  const interpret = deps.interpretVoiceOrder || (usingMocks ? null : interpretVoiceOrder);
  if (!interpret) return body;
  try {
    const rewritten = rewriteSpokenOrder(await interpret({ transcript: result.body, pending, items }, deps) || body, pending);
    if (!rewritten) return body;
    if (
      commandOf(rewritten)
      || recommendIntentOf(rewritten)
      || loyaltyCommandOf(rewritten)
      || commandOfOrder(rewritten)
      || matchItems(rewritten, items).length
      || /^\d+$/.test(rewritten)
      || /^(yes|no|delivery|takeaway)$/i.test(rewritten)
    ) {
      return rewritten;
    }
    return body;
  } catch (err) {
    logger.warn('notifications.whatsapp.autoreply', 'Voice interpret failed', { error: err.message });
    return body;
  }
}

function commandOf(body) {
  const token = stripVoicePrefix(body)
    .toLowerCase()
    .replace(/^[/#]+/, '')
    .replace(/[.!?]+$/g, '');
  if (token === 'menu' || token === 'hours' || token === 'help') return token;
  if (token === 'best sellers' || token === 'bestsellers' || token === 'best-sellers') return 'bestsellers';
  if (token === 'cart' || token === 'confirm' || token === 'cancel' || token === 'order') return token;
  if (token === 'repeat' || token === 'same' || token === 'again') return 'repeat';
  if (token === 'points') return 'points';
  if (token === 'reserve' || token === 'reservation') return 'reserve';
  return '';
}

function formatPrice(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '';
  return amount.toFixed(2).replace(/\.00$/, '');
}

function isActiveItem(item) {
  if (!item || item.deleted_at) return false;
  return item.available !== false;
}

function isVisibleCategory(category) {
  if (!category || category.deleted_at) return false;
  return category.show_in_menu !== false;
}

function sortByPriorityName(left, right) {
  const priority = Number(left && left.priority != null ? left.priority : 0)
    - Number(right && right.priority != null ? right.priority : 0);
  if (priority !== 0) return priority;
  const position = Number(left && left.position != null ? left.position : 0)
    - Number(right && right.position != null ? right.position : 0);
  if (position !== 0) return position;
  return String((left && left.name) || '').localeCompare(String((right && right.name) || ''));
}

function formatMenuCatalog(items = [], categories = []) {
  const visibleCategories = [...categories].filter(isVisibleCategory).sort(sortByPriorityName);
  const categoryById = new Map(visibleCategories.map((category) => [recordKey(category.id), category]));
  const grouped = new Map();
  const uncategorized = [];

  for (const item of items) {
    if (!isActiveItem(item)) continue;
    const name = String(item.name || '').trim();
    if (!name) continue;
    const cats = Array.isArray(item.categories) ? item.categories : [];
    const visible = cats
      .map((category) => {
        const key = recordKey(category && category.id != null ? category.id : category);
        return categoryById.get(key) || (typeof category === 'object' && isVisibleCategory(category) ? category : null);
      })
      .filter(Boolean);
    if (cats.length > 0 && visible.length === 0) continue;
    const line = formatMenuLine(item) || (formatPrice(item.price) ? `${name} — ${formatPrice(item.price)}` : name);
    if (visible.length === 0) {
      uncategorized.push({ item, line });
      continue;
    }
    for (const category of visible) {
      const key = recordKey(category.id) || String(category.name || '');
      if (!grouped.has(key)) grouped.set(key, { category, lines: [] });
      grouped.get(key).lines.push({ item, line });
    }
  }

  const sections = [];
  for (const category of visibleCategories) {
    const key = recordKey(category.id);
    const group = grouped.get(key);
    if (!group || group.lines.length === 0) continue;
    const lines = group.lines.sort((a, b) => sortByPriorityName(a.item, b.item)).map((row) => row.line);
    const title = String(category.name || '').trim() || 'Menu';
    sections.push(`${title}\n${lines.join('\n')}`);
  }

  if (uncategorized.length > 0) {
    const lines = uncategorized.sort((a, b) => sortByPriorityName(a.item, b.item)).map((row) => row.line);
    sections.push(sections.length ? `Other\n${lines.join('\n')}` : lines.join('\n'));
  }

  if (sections.length === 0) return EMPTY_MENU;
  return capWhatsappText(`Menu\n${sections.join('\n\n')}\n\n${ORDER_HINT}`);
}

function greetingReply(config = {}, profile = {}) {
  if (profile && (profile.name || profile.lastOrder)) {
    return capWhatsappText(greetingFor(profile, config));
  }
  const greeting = savedText(config.greetingText, DEFAULT_GREETING);
  if (greeting.toLowerCase().includes('menu') && greeting.toLowerCase().includes('hours') && greeting.toLowerCase().includes('help')) {
    return capWhatsappText(greeting);
  }
  return capWhatsappText(`${greeting}\n\n${GREETING_PROMPT}`);
}

function chooseAutoReply({ body, firstMessage, config = {}, catalogText, profile } = {}) {
  const command = commandOf(body);
  if (firstMessage && !command) {
    return { kind: 'greeting', text: greetingReply(config, profile) };
  }
  if (command === 'menu') {
    return { kind: 'menu', text: capWhatsappText(catalogText || EMPTY_MENU) };
  }
  if (command === 'bestsellers') {
    return { kind: 'bestsellers', text: '' };
  }
  if (command === 'hours') {
    return { kind: 'hours', text: capWhatsappText(savedText(config.hoursText, DEFAULT_HOURS)) };
  }
  if (command === 'points' || command === 'reserve') {
    return { kind: command, text: '' };
  }
  if (firstMessage) {
    return { kind: 'greeting', text: greetingReply(config, profile) };
  }
  return { kind: 'help', text: capWhatsappText(savedText(config.helpText, DEFAULT_HELP)) };
}

function createReplyRateLimiter(options = {}) {
  const windowMs = options.windowMs == null ? RATE_WINDOW_MS : Number(options.windowMs);
  const maxPerWindow = options.maxPerWindow == null ? RATE_MAX_PER_WINDOW : Number(options.maxPerWindow);
  const minIntervalMs = options.minIntervalMs == null ? RATE_MIN_INTERVAL_MS : Number(options.minIntervalMs);
  const hits = new Map();

  function prune(now) {
    for (const [phone, times] of hits.entries()) {
      const next = times.filter((time) => now - time < windowMs);
      if (next.length === 0) hits.delete(phone);
      else hits.set(phone, next);
    }
  }

  return {
    allow(phone, now = Date.now()) {
      const key = normalizeWhatsappPhone(phone);
      if (!key) return false;
      prune(now);
      const times = hits.get(key) || [];
      const last = times[times.length - 1];
      if (last && now - last < minIntervalMs) return false;
      if (times.length >= maxPerWindow) return false;
      times.push(now);
      hits.set(key, times);
      return true;
    },
    reset() {
      hits.clear();
    },
  };
}

const defaultRateLimiter = createReplyRateLimiter();

function isFirstCustomerMessage(messages = []) {
  const inbound = messages.filter((row) => row && row.direction === 'in');
  return inbound.length <= 1;
}

function isOwnNumber(phone, config = {}) {
  const ours = normalizeWhatsappPhone(config.from);
  const theirs = normalizeWhatsappPhone(phone);
  if (!ours || !theirs) return false;
  return phonesMatch(ours, theirs);
}

async function resolveDb(db) {
  return db || getClient();
}

async function loadLiveCatalog(db) {
  const client = await resolveDb(db);
  return loadWhatsappCatalog(client, { withTax: false, limit: CATALOG_ITEM_LIMIT });
}

async function maybeAutoReply(result = {}, deps = {}) {
  if (!result || result.stored !== true) {
    return { replied: false, reason: result && result.duplicate ? 'duplicate' : 'not_stored' };
  }

  const getConfig = deps.getChannelTransportConfig || getChannelTransportConfig;
  const config = deps.config || result.config || await getConfig('whatsapp');
  if (!config || !config.inboundEnabled) {
    return { replied: false, reason: 'disabled' };
  }

  result = { ...result, body: stripVoicePrefix(result.body) };
  const phone = normalizeWhatsappPhone(result.phone || (result.conversation && result.conversation.phone));
  if (!phone) {
    return { replied: false, reason: 'empty_sender' };
  }
  if (isOwnNumber(phone, config)) {
    return { replied: false, reason: 'echo' };
  }
  if (result.message && result.message.direction === 'out') {
    return { replied: false, reason: 'echo' };
  }

  const conversationId = result.conversation && result.conversation.id;
  let conversation = result.conversation || {};
  const usingMocks = Boolean(deps.listMessages || deps.sendWhatsapp || deps.getConversation || deps.handleOrderMessage || deps.loadGuestProfile);
  if (conversationId && (deps.getConversation || !usingMocks)) {
    const loadConversation = deps.getConversation || getConversation;
    try {
      const loaded = await loadConversation(conversationId, deps.db);
      if (loaded) conversation = loaded;
    } catch {
      // Keep the stored conversation snapshot if a reload fails.
    }
  }
  if (conversation.blocked) {
    return { replied: false, reason: 'blocked' };
  }
  if (conversation.agent_taken) {
    return { replied: false, reason: 'agent_taken' };
  }

  const limiter = deps.rateLimiter || defaultRateLimiter;
  const now = typeof deps.now === 'function' ? deps.now() : Date.now();
  if (!limiter.allow(phone, now)) {
    return { replied: false, reason: 'rate_limited' };
  }

  const loadMessages = deps.listMessages || listMessages;
  const messages = conversationId ? await loadMessages(conversationId, { limit: 1000 }, deps.db) : [];
  const firstMessage = isFirstCustomerMessage(messages);
  const loadProfile = deps.loadGuestProfile || (usingMocks ? async () => ({ name: conversation.customer_name || '' }) : loadGuestProfile);
  let profile = {};
  try {
    profile = await loadProfile({ conversation, phone }, deps.db);
  } catch {
    profile = { name: conversation.customer_name || '' };
  }

  const loadState = deps.loadConversationState || (usingMocks ? async () => ({ pending: null }) : loadConversationState);
  const conversationState = conversationId
    ? await loadState(conversationId, deps.db).catch(() => ({ pending: null }))
    : { pending: null };
  result = {
    ...result,
    body: await prepareVoiceBody(result, {
      pending: conversationState && conversationState.pending,
      deps,
      usingMocks,
    }),
  };

  let catalogText = '';
  if (commandOf(result.body) === 'menu') {
    const loadCatalog = deps.loadLiveCatalog || loadLiveCatalog;
    const catalog = await loadCatalog(deps.db);
    catalogText = formatMenuCatalog(catalog.items || catalog, catalog.categories || []);
  }

  let chosen = chooseAutoReply({
    body: result.body,
    firstMessage,
    config,
    catalogText,
    profile,
  });
  const inboundCommand = commandOf(result.body);
  if (result.voiceFailed) {
    chosen = { kind: 'voice_failed', text: VOICE_FAIL_REPLY };
  } else if (inboundCommand === 'bestsellers' || recommendIntentOf(result.body)) {
    const loadBestsellers = deps.loadBestsellerReply || loadBestsellerReply;
    const bestsellers = await loadBestsellers(deps.db, deps);
    chosen = { kind: 'bestsellers', text: capWhatsappText(bestsellers.text) };
  }
  const reservePending = isReservePending(conversationState && conversationState.pending);
  const loyaltyCommand = loyaltyCommandOf(result.body);
  const shouldHandleLoyalty = loyaltyCommand === 'points'
    || loyaltyCommand === 'reserve'
    || reservePending
    || (loyaltyCommand === 'cancel' && reservePending);
  if (shouldHandleLoyalty) {
    const loyalty = deps.handleLoyaltyMessage || handleLoyaltyMessage;
    const handled = await loyalty({
      body: result.body,
      conversation: { ...(result.conversation || {}), ...(conversation || {}) },
      phone,
    }, { ...deps, profile });
    if (handled && handled.handled) {
      chosen = { kind: handled.kind, text: capWhatsappText(handled.text) };
    }
  }
  const fulfillment = conversationState && conversationState.fulfillment;
  const pendingKind = conversationState && conversationState.pending && conversationState.pending.kind;
  const needsChannel = !(fulfillment && fulfillment.orderType);
  const channelPending = pendingKind === 'choose_channel' || pendingKind === 'choose_address';
  const locationInbound = Boolean(result.location) || /^\[location\]/i.test(String(result.body || ''));
  const shouldHandleOrder = !result.voiceFailed && !shouldHandleLoyalty && (
    chosen.kind === 'help'
    || chosen.kind === 'greeting'
    || inboundCommand === 'repeat'
    || locationInbound
    || ((needsChannel || channelPending) && (chosen.kind === 'menu' || inboundCommand === 'menu'))
  );
  if (shouldHandleOrder) {
    const order = deps.handleOrderMessage || handleOrderMessage;
    const handled = await order({
      body: result.body,
      conversation: result.conversation,
      phone,
      config,
      location: result.location || null,
    }, { ...deps, profile });
    if (handled && handled.handled) {
      const prefix = firstMessage && handled.kind !== 'greeting' ? `${greetingReply(config, profile)}\n\n` : '';
      chosen = { kind: handled.kind, text: capWhatsappText(`${prefix}${handled.text}`) };
    } else if (firstMessage) {
      chosen = { kind: 'greeting', text: greetingReply(config, profile) };
    }
  } else if (firstMessage && (chosen.kind === 'menu' || chosen.kind === 'bestsellers')) {
    chosen = {
      kind: chosen.kind,
      text: capWhatsappText(`${greetingReply(config, profile)}\n\n${chosen.text}`),
    };
  }
  if (!chosen.text) {
    return { replied: false, reason: 'empty_reply', kind: chosen.kind };
  }

  const send = deps.sendWhatsapp || sendWhatsapp;
  const sent = await send({ to: phone, body: chosen.text });

  const record = deps.recordOutboundMessage || recordOutboundMessage;
  try {
    await record({
      phone,
      body: chosen.text,
      providerMessageId: sent && sent.sid ? sent.sid : undefined,
    }, deps.db);
  } catch (err) {
    logger.warn('notifications.whatsapp.autoreply', 'Reply sent but was not stored', {
      phone,
      error: err.message,
    });
  }

  if (result.fromVoice && !result.voiceFailed) {
    try {
      const speak = deps.synthesizeSpeech || synthesizeSpeech;
      const audio = await speak(chosen.text, deps);
      if (audio && audio.audioBase64) {
        const sendVoice = deps.sendWhatsappVoice || sendWhatsappVoice;
        await sendVoice({
          to: phone,
          audioBase64: audio.audioBase64,
          mimeType: audio.mimeType || 'audio/ogg',
        });
      }
    } catch (err) {
      logger.warn('notifications.whatsapp.autoreply', 'Voice reply was not sent', {
        phone,
        error: err.message,
      });
    }
  }

  return {
    replied: true,
    kind: chosen.kind,
    body: chosen.text,
    sid: sent && sent.sid ? sent.sid : null,
  };
}

const ORDER_RETRY = 'Sorry, I could not finish that just now. Reply CART to review, CONFIRM to try again, or HELP.';

async function maybeAutoReplySafe(result = {}, deps = {}) {
  try {
    return await maybeAutoReply(result, deps);
  } catch (err) {
    logger.warn('notifications.whatsapp.autoreply', 'Auto-reply failed', {
      phone: result && result.phone,
      error: err.message,
    });
    try {
      if (!result || result.stored !== true) {
        return { replied: false, reason: 'error', error: err.message };
      }
      const getConfig = deps.getChannelTransportConfig || getChannelTransportConfig;
      const config = deps.config || result.config || await getConfig('whatsapp');
      const phone = normalizeWhatsappPhone(result.phone || (result.conversation && result.conversation.phone));
      if (!config || !config.inboundEnabled || !phone || isOwnNumber(phone, config)) {
        return { replied: false, reason: 'error', error: err.message };
      }
      const send = deps.sendWhatsapp || sendWhatsapp;
      const sent = await send({ to: phone, body: ORDER_RETRY });
      const record = deps.recordOutboundMessage || recordOutboundMessage;
      try {
        await record({
          phone,
          body: ORDER_RETRY,
          providerMessageId: sent && sent.sid ? sent.sid : undefined,
        }, deps.db);
      } catch (storeErr) {
        logger.warn('notifications.whatsapp.autoreply', 'Retry reply sent but was not stored', {
          phone,
          error: storeErr.message,
        });
      }
      return {
        replied: true,
        kind: 'error',
        body: ORDER_RETRY,
        sid: sent && sent.sid ? sent.sid : null,
        error: err.message,
      };
    } catch (replyErr) {
      logger.warn('notifications.whatsapp.autoreply', 'Auto-reply failed and retry reply was not sent', {
        phone: result && result.phone,
        error: replyErr.message,
      });
      return { replied: false, reason: 'error', error: err.message };
    }
  }
}

module.exports = {
  WHATSAPP_TEXT_LIMIT,
  GREETING_PROMPT,
  DEFAULT_GREETING,
  DEFAULT_HOURS,
  DEFAULT_HELP,
  EMPTY_MENU,
  capWhatsappText,
  stripVoicePrefix,
  commandOf,
  formatMenuCatalog,
  ORDER_HINT,
  greetingReply,
  chooseAutoReply,
  greetingFor,
  createReplyRateLimiter,
  isFirstCustomerMessage,
  loadLiveCatalog,
  maybeAutoReply,
  maybeAutoReplySafe,
  resetAutoReplyRateLimit: () => defaultRateLimiter.reset(),
};
