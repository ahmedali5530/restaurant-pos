'use strict';

/**
 * WhatsApp rows become automation events the worker can match.
 *
 *   bun test src/modules/automation/events.whatsapp.test.js
 */

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test-user';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test-pass';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  EVENT_NAMES,
  EVENT_SOURCES,
  WHATSAPP_PROGRESS_EVENTS,
  expandSourceEvents,
  formatEventFacts,
} = require('./events');

test('automation catalog includes WhatsApp subscribe events', () => {
  for (const name of [
    'WhatsAppConversationStarted',
    'WhatsAppMessageReceived',
    'WhatsAppOrderPlaced',
    'WhatsAppOrderAccepted',
    'WhatsAppOrderReady',
    'WhatsAppOrderOutForDelivery',
    'WhatsAppOrderCancelled',
  ]) {
    assert.equal(EVENT_NAMES.includes(name), true);
  }
  assert.equal(EVENT_SOURCES.some((source) => source.key === 'WhatsAppMessageReceived'), true);
  assert.equal(EVENT_SOURCES.some((source) => source.key === 'whatsapp_progress'), true);
});

test('WhatsApp progress notices expand to the matching milestone event', async () => {
  const source = EVENT_SOURCES.find((entry) => entry.key === 'whatsapp_progress');
  const events = await expandSourceEvents(source, {
    id: 'order_progress_notice:ready1',
    milestone: 'ready',
    updated_at: '2026-12-26T08:00:00.000Z',
  });
  assert.equal(events.length, 1);
  assert.equal(events[0].eventName, 'WhatsAppOrderReady');
  assert.equal(WHATSAPP_PROGRESS_EVENTS.out_for_delivery, 'WhatsAppOrderOutForDelivery');
});

test('WhatsApp event summaries include phone and message', () => {
  const text = formatEventFacts({
    event: 'WhatsAppMessageReceived',
    name: 'Maria',
    customer: 'Maria',
    phone: '923404665618',
    message: 'MENU',
    at: '26 Dec 2026, 13:00',
  });
  assert.match(text, /WhatsApp message received — Maria/);
  assert.match(text, /Phone: 923404665618/);
  assert.match(text, /Message: MENU/);
});
