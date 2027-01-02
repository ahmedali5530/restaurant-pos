'use strict';

/**
 * Unit tests for WhatsApp inbound auto-reply rules and send/store hook.
 *
 *   bun test src/modules/notifications/whatsapp.inbound.autoreply.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  WHATSAPP_TEXT_LIMIT,
  GREETING_PROMPT,
  capWhatsappText,
  commandOf,
  formatMenuCatalog,
  chooseAutoReply,
  createReplyRateLimiter,
  isFirstCustomerMessage,
  maybeAutoReply,
  maybeAutoReplySafe,
} = require('./whatsapp.inbound.autoreply');
const { receiveInboundText } = require('./whatsapp.inbound.receive');

function enabledConfig(extra = {}) {
  return {
    configured: true,
    provider: 'web',
    from: '15550000',
    inboundEnabled: true,
    greetingText: 'Welcome to the cafe.',
    hoursText: 'Open 9am to 9pm.',
    helpText: 'Ask a member of staff if you need more.',
    ...extra,
  };
}

test('first MENU message can return the catalog instead of only a greeting', () => {
  const chosen = chooseAutoReply({
    body: 'MENU',
    firstMessage: true,
    config: enabledConfig(),
    catalogText: 'Menu\nSoup — 5',
  });
  assert.equal(chosen.kind, 'menu');
  assert.match(chosen.text, /Soup/);
});

test('first hello still greets the customer', () => {
  const chosen = chooseAutoReply({
    body: 'hello',
    firstMessage: true,
    config: enabledConfig(),
  });
  assert.equal(chosen.kind, 'greeting');
  assert.match(chosen.text, /Welcome to the cafe/);
  assert.match(chosen.text, new RegExp(GREETING_PROMPT));
});

test('later MENU HOURS HELP and unknown text follow first-match rules', () => {
  const config = enabledConfig();
  assert.equal(chooseAutoReply({ body: 'menu', firstMessage: false, config, catalogText: 'Menu\nTea — 2' }).kind, 'menu');
  assert.equal(chooseAutoReply({ body: 'HOURS', firstMessage: false, config }).text, 'Open 9am to 9pm.');
  assert.equal(chooseAutoReply({ body: 'help', firstMessage: false, config }).text, 'Ask a member of staff if you need more.');
  assert.equal(chooseAutoReply({ body: 'table for two', firstMessage: false, config }).kind, 'help');
});

test('command matching ignores case, slash, and trailing punctuation', () => {
  assert.equal(commandOf(' MENU! '), 'menu');
  assert.equal(commandOf('/hours'), 'hours');
  assert.equal(commandOf('Help?'), 'help');
  assert.equal(commandOf('menu please'), '');
  assert.equal(commandOf('POINTS'), 'points');
  assert.equal(commandOf('reservation'), 'reserve');
});

test('POINTS and RESERVE skip the greeting so the command can run', () => {
  const config = enabledConfig();
  assert.equal(chooseAutoReply({ body: 'POINTS', firstMessage: true, config }).kind, 'points');
  assert.equal(chooseAutoReply({ body: 'RESERVE', firstMessage: false, config }).kind, 'reserve');
});

test('catalog text uses active items and visible categories and stays compact', () => {
  const text = formatMenuCatalog(
    [
      { name: 'Soup', price: 5, available: true, categories: [{ id: 'category:starters', name: 'Starters' }] },
      { name: 'Sold out pie', price: 8, available: false, categories: [{ id: 'category:starters', name: 'Starters' }] },
      { name: 'Hidden special', price: 9, available: true, categories: [{ id: 'category:secret', name: 'Secret', show_in_menu: false }] },
      { name: 'Tea', price: 2.5, available: true, categories: [] },
    ],
    [
      { id: 'category:starters', name: 'Starters', priority: 1 },
      { id: 'category:secret', name: 'Secret', show_in_menu: false },
    ],
  );
  assert.match(text, /^Menu\nStarters\nSoup — 5/);

  assert.match(text, /small Chicken Fajita/);
  assert.match(text, /Tea — 2.50/);
  assert.equal(text.includes('Sold out pie'), false);
  assert.equal(text.includes('Hidden special'), false);
});

test('catalog text includes description and allergens when present', () => {
  const text = formatMenuCatalog(
    [{
      name: 'Soup',
      price: 5,
      available: true,
      description: 'Tomato broth',
      allergens: ['dairy'],
      categories: [{ id: 'category:starters', name: 'Starters' }],
    }],
    [{ id: 'category:starters', name: 'Starters', priority: 1 }],
  );
  assert.match(text, /Soup — 5/);
  assert.match(text, /Tomato broth/);
  assert.match(text, /Allergens: dairy/);
});

test('caps replies to the WhatsApp text limit', () => {
  const long = `Menu\n${'Item — 1\n'.repeat(400)}`;
  const capped = capWhatsappText(long);
  assert.ok(capped.length <= WHATSAPP_TEXT_LIMIT);
  assert.ok(capped.endsWith('…'));
});

test('first customer message is the only inbound row', () => {
  assert.equal(isFirstCustomerMessage([{ direction: 'in' }]), true);
  assert.equal(isFirstCustomerMessage([{ direction: 'in' }, { direction: 'out' }]), true);
  assert.equal(isFirstCustomerMessage([{ direction: 'in' }, { direction: 'out' }, { direction: 'in' }]), false);
});

test('rate limiter blocks a flood from the same phone', () => {
  const limiter = createReplyRateLimiter({ windowMs: 60_000, maxPerWindow: 3, minIntervalMs: 0 });
  assert.equal(limiter.allow('15551212', 1_000), true);
  assert.equal(limiter.allow('15551212', 1_100), true);
  assert.equal(limiter.allow('15551212', 1_200), true);
  assert.equal(limiter.allow('15551212', 1_300), false);
  assert.equal(limiter.allow('15559999', 1_300), true);
});

test('does not reply when inbound auto-reply is disabled', async () => {
  let sent = false;
  const reply = await maybeAutoReply(
    { stored: true, phone: '15551212', body: 'MENU', conversation: { id: 'whatsapp_conversation:c1' } },
    {
      config: enabledConfig({ inboundEnabled: false }),
      sendWhatsapp: async () => {
        sent = true;
        return { sid: 'out.1' };
      },
      recordOutboundMessage: async () => {
        throw new Error('should not record');
      },
    },
  );
  assert.equal(reply.replied, false);
  assert.equal(reply.reason, 'disabled');
  assert.equal(sent, false);
});

test('does not reply to duplicates or outbound echoes', async () => {
  const duplicate = await maybeAutoReply(
    { stored: false, duplicate: true, phone: '15551212', body: 'MENU' },
    { config: enabledConfig() },
  );
  assert.equal(duplicate.reason, 'duplicate');

  let sent = false;
  const echo = await maybeAutoReply(
    { stored: true, phone: '15550000', body: 'thanks', conversation: { id: 'whatsapp_conversation:c1' } },
    {
      config: enabledConfig(),
      sendWhatsapp: async () => {
        sent = true;
        return { sid: 'out.echo' };
      },
    },
  );
  assert.equal(echo.reason, 'echo');
  assert.equal(sent, false);
});

test('does not reply when the chat is blocked or taken by staff', async () => {
  let sent = false;
  const blocked = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'MENU',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212', blocked: true },
    },
    {
      config: enabledConfig(),
      sendWhatsapp: async () => {
        sent = true;
        return { sid: 'out.blocked' };
      },
    },
  );
  assert.equal(blocked.replied, false);
  assert.equal(blocked.reason, 'blocked');

  const taken = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'MENU',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212', agent_taken: true },
    },
    {
      config: enabledConfig(),
      sendWhatsapp: async () => {
        sent = true;
        return { sid: 'out.taken' };
      },
    },
  );
  assert.equal(taken.replied, false);
  assert.equal(taken.reason, 'agent_taken');
  assert.equal(sent, false);
});

test('answers best-seller questions from paid-order ranking', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  const reply = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: '[voice] best sellers',
      fromVoice: true,
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: '[voice] best sellers' },
    },
    {
      config: enabledConfig(),
      rateLimiter: limiter,
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: '[voice] best sellers' },
      ],
      loadBestsellerReply: async () => ({ text: 'Best sellers:\n1. Soup — 5\n\nReply with a dish name to order.' }),
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.out.best' };
      },
      recordOutboundMessage: async () => ({ duplicate: false }),
      synthesizeSpeech: async () => null,
    },
  );
  assert.equal(reply.replied, true);
  assert.equal(reply.kind, 'bestsellers');
  assert.match(sends[0].body, /Best sellers/);
});

test('uses Kashif to rewrite a garbled voice dish onto the menu', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  let ordered = '';
  const reply = await maybeAutoReply(
    {
      stored: true,
      fromVoice: true,
      phone: '15551212',
      body: '[voice] She convinced six piece.',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: '[voice] She convinced six piece.' },
    },
    {
      config: enabledConfig(),
      rateLimiter: limiter,
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: '[voice] She convinced six piece.' },
      ],
      loadConversationState: async () => ({ pending: null, cart: [] }),
      loadOrderCatalog: async () => ({
        items: [
          { id: 'menu_item:wings-4', name: 'Chicken Wings 4PC', available: true, groups: [] },
          { id: 'menu_item:wings-6', name: 'Chicken Wings 6PC', available: true, groups: [] },
          { id: 'menu_item:garlic-6', name: 'Garlic Bread -6PC', available: true, groups: [] },
        ],
      }),
      interpretVoiceOrder: async () => 'Chicken Wings 6PC',
      handleOrderMessage: async ({ body }) => {
        ordered = body;
        return { handled: true, kind: 'added', text: 'Added 1 x Chicken Wings 6PC' };
      },
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.out.voice' };
      },
      recordOutboundMessage: async () => ({ duplicate: false }),
      synthesizeSpeech: async () => null,
    },
  );
  assert.equal(reply.replied, true);
  assert.match(ordered, /Chicken Wings 6PC/);
  assert.match(sends[0].body, /Chicken Wings 6PC/);
});

test('answers mixed Urdu menu and delivery voice asks instead of repeating the channel prompt', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  const state = { cart: [], pending: null, fulfillment: {} };
  const catalog = {
    items: [{ id: 'menu_item:tea', name: 'Tea', price: 2, available: true, categories: [] }],
    categories: [],
  };
  const deps = {
    config: enabledConfig(),
    rateLimiter: limiter,
    loadConversationState: async () => state,
    saveConversationState: async (_id, next) => { Object.assign(state, next); },
    loadOrderCatalog: async () => catalog,
    loadLiveCatalog: async () => catalog,
    loadCheckoutContext: async () => ({
      enableDelivery: true,
      deliveryCharges: 99,
      minimumOrder: 0,
      deliveryTime: 45,
      timing: [],
      paymentTypes: [],
      taxByItem: null,
    }),
    loadGuestProfile: async () => ({ name: '' }),
    sendWhatsapp: async (payload) => {
      sends.push(payload);
      return { sid: `wamid.out.${sends.length}` };
    },
    recordOutboundMessage: async () => ({ duplicate: false }),
    synthesizeSpeech: async () => null,
  };

  const first = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: '[voice] ہیلو مجھے جلدی سے مینیو شیئر کرو اپنا۔',
      fromVoice: true,
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: '[voice] ہیلو مجھے جلدی سے مینیو شیئر کرو اپنا۔' },
    },
    {
      ...deps,
      listMessages: async () => [{ direction: 'in', body: '[voice] ہیلو مجھے جلدی سے مینیو شیئر کرو اپنا۔' }],
    },
  );
  assert.equal(first.replied, true);
  assert.match(sends[0].body, /Tea|مینو/);
  assert.equal(state.pending.kind, 'choose_channel');

  const mixed = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: '[voice] Hello مجھے اپنا menu share کرو جلدی۔',
      fromVoice: true,
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: '[voice] Hello مجھے اپنا menu share کرو جلدی۔' },
    },
    {
      ...deps,
      listMessages: async () => [
        { direction: 'in', body: '[voice] ہیلو مجھے جلدی سے مینیو شیئر کرو اپنا۔' },
        { direction: 'out', body: sends[0].body },
        { direction: 'in', body: '[voice] Hello مجھے اپنا menu share کرو جلدی۔' },
      ],
    },
  );
  assert.equal(mixed.replied, true);
  assert.match(sends[1].body, /Tea|مینو/);
  assert.doesNotMatch(sends[1].body, /ڈیلیوری ہے یا ٹیک اوے|Delivery or Takeaway/);

  const delivery = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: '[voice] میں نے ڈیلیوری کروانی ہے، مینیو دکھاؤ۔',
      fromVoice: true,
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: '[voice] میں نے ڈیلیوری کروانی ہے، مینیو دکھاؤ۔' },
    },
    {
      ...deps,
      listMessages: async () => [
        { direction: 'in', body: '[voice] ہیلو مجھے جلدی سے مینیو شیئر کرو اپنا۔' },
        { direction: 'out', body: sends[0].body },
        { direction: 'in', body: '[voice] میں نے ڈیلیوری کروانی ہے، مینیو دکھاؤ۔' },
      ],
    },
  );
  assert.equal(delivery.replied, true);
  assert.equal(state.fulfillment.orderType, 'delivery');
  assert.equal(state.pending.kind, 'choose_address');
  assert.equal(state.pending.deferred, 'MENU');
  assert.match(sends[2].body, /پتہ|address|location|Maps|لوکیشن/i);
});

test('answers a delivery charges question from the live delivery settings', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  const reply = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: '[voice] ہیلو ڈیلیوری چارجز کیا ہیں آپ کے؟',
      fromVoice: true,
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: '[voice] ہیلو ڈیلیوری چارجز کیا ہیں آپ کے؟' },
    },
    {
      config: enabledConfig({ helpText: 'type HELP MENU HOURS or ORDER to start process' }),
      rateLimiter: limiter,
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: '[voice] ہیلو ڈیلیوری چارجز کیا ہیں آپ کے؟' },
      ],
      loadConversationState: async () => ({ pending: null, cart: [], fulfillment: {} }),
      loadOrderCatalog: async () => ({
        items: [{ id: 'menu_item:tea', name: 'Tea', price: 2, available: true, categories: [] }],
        categories: [],
      }),
      loadCheckoutContext: async () => ({
        enableDelivery: true,
        deliveryCharges: 99,
        minimumOrder: 0,
        deliveryTime: 45,
        timing: [],
        paymentTypes: [],
        taxByItem: null,
      }),
      handleOrderMessage: async () => ({ handled: false }),
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.out.charges' };
      },
      recordOutboundMessage: async () => ({ duplicate: false }),
      synthesizeSpeech: async () => null,
    },
  );
  assert.equal(reply.replied, true);
  assert.match(sends[0].body, /99/);
  assert.match(sends[0].body, /چارجز|charges/i);
  assert.doesNotMatch(sends[0].body, /مینو، اوقات، مدد/);
});

test('maps typed Urdu menu and help onto the English commands and replies in Urdu', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  const menuReply = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'مینو',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'مینو' },
    },
    {
      config: enabledConfig(),
      rateLimiter: limiter,
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: 'مینو' },
      ],
      loadConversationState: async () => ({ pending: null, cart: [] }),
      loadLiveCatalog: async () => ({
        items: [{ id: 'menu_item:tea', name: 'Tea', price: 2, available: true, categories: [] }],
        categories: [],
      }),
      handleOrderMessage: async () => ({ handled: false }),
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.out.urdu.menu' };
      },
      recordOutboundMessage: async () => ({ duplicate: false }),
    },
  );
  assert.equal(menuReply.replied, true);
  assert.equal(menuReply.kind, 'menu');
  assert.match(sends[0].body, /مینو|Tea/);

  const helpReply = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'ہیلپ',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'ہیلپ' },
    },
    {
      config: enabledConfig({ helpText: 'type HELP MENU HOURS or ORDER to start process' }),
      rateLimiter: limiter,
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: 'ہیلپ' },
      ],
      loadConversationState: async () => ({ pending: null, cart: [] }),
      handleOrderMessage: async () => ({ handled: false }),
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.out.urdu.help' };
      },
      recordOutboundMessage: async () => ({ duplicate: false }),
    },
  );
  assert.equal(helpReply.replied, true);
  assert.equal(helpReply.kind, 'help');
  assert.match(sends[1].body, /مینو/);
  assert.doesNotMatch(sends[1].body, /type HELP MENU HOURS/);
});

test('sends through sendWhatsapp and records the outbound reply', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  const recorded = [];
  const reply = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'HOURS',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'HOURS' },
    },
    {
      config: enabledConfig(),
      rateLimiter: limiter,
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: 'HOURS' },
      ],
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.out.hours' };
      },
      recordOutboundMessage: async (input) => {
        recorded.push(input);
        return { duplicate: false };
      },
    },
  );
  assert.equal(reply.replied, true);
  assert.equal(reply.kind, 'hours');
  assert.deepEqual(sends, [{ to: '15551212', body: 'Open 9am to 9pm.' }]);
  assert.equal(recorded[0].providerMessageId, 'wamid.out.hours');
  assert.equal(recorded[0].body, 'Open 9am to 9pm.');
});

test('sends a retry reply when confirm handling throws', async () => {
  const sends = [];
  const reply = await maybeAutoReplySafe(
    {
      stored: true,
      phone: '15551212',
      body: 'confirm',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
    },
    {
      config: enabledConfig(),
      rateLimiter: createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 }),
      listMessages: async () => [
        { direction: 'in', body: 'hello' },
        { direction: 'out', body: 'Welcome' },
        { direction: 'in', body: 'confirm' },
      ],
      handleOrderMessage: async () => {
        throw new Error('order_item coerce');
      },
      sendWhatsapp: async (payload) => {
        sends.push(payload);
        return { sid: 'wamid.retry' };
      },
      recordOutboundMessage: async () => ({ duplicate: false }),
    },
  );
  assert.equal(reply.replied, true);
  assert.equal(reply.kind, 'error');
  assert.match(reply.body, /CONFIRM to try again/);
  assert.deepEqual(sends, [{ to: '15551212', body: reply.body }]);
});

test('receiveInboundText replies only after a newly stored message', async () => {
  const replies = [];
  const stored = await receiveInboundText(
    { provider: 'web', from: '15551212', body: 'hello', id: 'wamid.hello' },
    {
      getChannelTransportConfig: async () => enabledConfig(),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async () => ({
        duplicate: false,
        conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
        message: { id: 'whatsapp_message:m1', body: 'hello', direction: 'in' },
      }),
      maybeAutoReply: async (result) => {
        replies.push(result);
        return { replied: true, kind: 'greeting' };
      },
    },
  );
  assert.equal(stored.stored, true);
  assert.equal(stored.config, undefined);
  assert.equal(replies.length, 1);
  assert.equal(replies[0].stored, true);

  const skipped = await receiveInboundText(
    { provider: 'web', from: '15551212', body: 'hello', id: 'wamid.hello' },
    {
      getChannelTransportConfig: async () => enabledConfig(),
      findMessageByProviderId: async () => ({ id: 'whatsapp_message:m1' }),
      recordInboundMessage: async () => {
        throw new Error('should not store');
      },
      maybeAutoReply: async () => {
        throw new Error('should not reply to a duplicate');
      },
    },
  );
  assert.equal(skipped.stored, false);
  assert.equal(skipped.reason, 'duplicate');
});

test('recommends less spicy dishes and answers a pizza price ask', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 10 });
  const sends = [];
  const catalog = {
    items: [
      { id: 'menu_item:salad', name: 'Fresh Salad', price: 400, available: true, categories: [{ name: 'Salads' }] },
      { id: 'menu_item:peri', name: 'Peri Peri', price: 0, available: true, categories: [{ name: 'Sides' }] },
      { id: 'menu_item:fajita', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Pizza' }], groups: [{ name: 'Size – Pizza', modifiers: [{ name: 'Large', price: 1999 }] }] },
    ],
    categories: [],
  };
  const deps = {
    config: enabledConfig(),
    rateLimiter: limiter,
    listMessages: async () => [
      { direction: 'in', body: 'hello' },
      { direction: 'out', body: 'Welcome' },
      { direction: 'in', body: 'later' },
    ],
    loadConversationState: async () => ({ pending: null, cart: [], fulfillment: { orderType: 'takeaway' } }),
    loadOrderCatalog: async () => catalog,
    interpretGuestOrder: async () => ({ intent: 'order', rewrite: '1 Peri Peri', lines: [{ quantity: 1, name: 'Peri Peri', size: '' }], unsure: false }),
    handleOrderMessage: async () => {
      throw new Error('should not treat these asks as orders');
    },
    sendWhatsapp: async (payload) => {
      sends.push(payload);
      return { sid: `wamid.out.${sends.length}` };
    },
    recordOutboundMessage: async () => ({ duplicate: false }),
    synthesizeSpeech: async () => null,
  };

  const mild = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'whats good today? something not too spicy',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'whats good today? something not too spicy' },
    },
    deps,
  );
  assert.equal(mild.replied, true);
  assert.match(sends[0].body, /less spicy/);
  assert.match(sends[0].body, /Fresh Salad/);
  assert.doesNotMatch(sends[0].body, /Peri Peri|match spicy/);

  const pizza = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'do u have pizza? how much is the large one',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'do u have pizza? how much is the large one' },
    },
    deps,
  );
  assert.equal(pizza.replied, true);
  assert.match(sends[1].body, /Chicken Fajita large — 1999/);
  assert.doesNotMatch(sends[1].body, /Which dish should I add/);

  const budget = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'do you have anything under 500',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'do you have anything under 500' },
    },
    {
      ...deps,
      loadOrderCatalog: async () => ({
        items: [
          { id: 'menu_item:palak', name: 'palak panner', price: 100, available: true, categories: [{ name: 'Punjabi' }] },
          { id: 'menu_item:beef', name: 'Beef Burger', price: 700, available: true, categories: [{ name: 'Burgers' }] },
        ],
        categories: [],
      }),
    },
  );
  assert.equal(budget.replied, true);
  assert.match(sends[2].body, /palak panner — 100/);
  assert.doesNotMatch(sends[2].body, /Beef Burger|do not have anything under 500/);
});

test('adds every listed budget dish for add all and similar phrases', async () => {
  const limiter = createReplyRateLimiter({ minIntervalMs: 0, maxPerWindow: 20 });
  const sends = [];
  const state = { cart: [], pending: null, fulfillment: { orderType: 'takeaway' } };
  const catalog = {
    items: [
      { id: 'menu_item:palak', name: 'palak panner', price: 100, available: true, categories: [{ name: 'Punjabi' }] },
      { id: 'menu_item:cola', name: 'Cola', price: 150, available: true, categories: [{ name: 'Drinks' }] },
      { id: 'menu_item:water-large', name: 'Large Water', price: 150, available: true, categories: [{ name: 'Drinks' }] },
      { id: 'menu_item:water-small', name: 'Small Water', price: 100, available: true, categories: [{ name: 'Drinks' }] },
      { id: 'menu_item:beef', name: 'Beef Burger', price: 700, available: true, categories: [{ name: 'Burgers' }] },
    ],
    categories: [],
  };
  const deps = {
    config: enabledConfig(),
    rateLimiter: limiter,
    listMessages: async () => [
      { direction: 'in', body: 'hello' },
      { direction: 'out', body: 'Welcome' },
      { direction: 'in', body: 'later' },
    ],
    loadConversationState: async () => state,
    saveConversationState: async (_id, next) => { Object.assign(state, next); },
    loadOrderCatalog: async () => catalog,
    interpretGuestOrder: async () => null,
    loadGuestProfile: async () => ({ name: '' }),
    loadDishCommentTags: async () => [],
    sendWhatsapp: async (payload) => {
      sends.push(payload);
      return { sid: `wamid.out.${sends.length}` };
    },
    recordOutboundMessage: async () => ({ duplicate: false }),
    synthesizeSpeech: async () => null,
  };

  const listed = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'do you have anything under 200',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'do you have anything under 200' },
    },
    deps,
  );
  assert.equal(listed.replied, true);
  assert.match(sends[0].body, /palak panner/);
  assert.match(sends[0].body, /add all/);
  assert.equal(state.pending && state.pending.kind, 'choose_item');
  assert.equal(state.pending.options.length, 4);

  const added = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'sab add karo',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'sab add karo' },
    },
    deps,
  );
  assert.equal(added.replied, true);
  assert.match(sends[1].body, /palak panner/);
  assert.match(sends[1].body, /Cola/);
  assert.equal(state.cart.some((line) => line.name === 'palak panner'), true);
  assert.equal(state.cart.some((line) => line.name === 'Cola'), true);
  assert.equal(state.cart.some((line) => line.name === 'Small Water'), true);

  state.cart = [];
  state.pending = null;
  const immediate = await maybeAutoReply(
    {
      stored: true,
      phone: '15551212',
      body: 'add everything under 200',
      conversation: { id: 'whatsapp_conversation:c1', phone: '15551212' },
      message: { direction: 'in', body: 'add everything under 200' },
    },
    deps,
  );
  assert.equal(immediate.replied, true);
  assert.equal(state.cart.some((line) => line.name === 'palak panner'), true);
  assert.equal(state.cart.some((line) => line.name === 'Cola'), true);
  assert.equal(state.cart.some((line) => line.name === 'Small Water'), true);
});

test('stores the inbound message and skips the reply when auto-reply is off', async () => {
  let stored = false;
  const result = await receiveInboundText(
    { provider: 'web', from: '15551212', body: 'MENU', id: 'wamid.off' },
    {
      getChannelTransportConfig: async () => enabledConfig({ inboundEnabled: false }),
      findMessageByProviderId: async () => null,
      recordInboundMessage: async () => {
        stored = true;
        return {
          duplicate: false,
          conversation: { id: 'whatsapp_conversation:c2', phone: '15551212' },
          message: { direction: 'in', body: 'MENU' },
        };
      },
      sendWhatsapp: async () => {
        throw new Error('should not send');
      },
    },
  );
  assert.equal(stored, true);
  assert.equal(result.stored, true);
  assert.equal(result.reply.replied, false);
  assert.equal(result.reply.reason, 'disabled');
});
