'use strict';

/**
 * Optional Kashif pass for WhatsApp voice notes.
 *
 * TinyASR transcripts are often conversational or slightly wrong. When the
 * rule matcher cannot pick a unique dish or command, Kashif rewrites the
 * transcript onto the live menu. Invented dishes are discarded.
 */

const logger = require('../../lib/logger');
const { chatCompletion } = require('../ai/ai.provider');
const { assertAllowed, recordUse, getLimits } = require('../ai/ai.quota');
const { rewriteSpokenOrder, stripVoicePrefix } = require('./whatsapp.speech');

const INTERPRET_TIMEOUT_MS = 10_000;

function categoryName(item) {
  const cats = Array.isArray(item && item.categories) ? item.categories : [];
  const first = cats.find((category) => category && category.name);
  return first ? String(first.name) : '';
}

function sizeNames(item) {
  const names = [];
  for (const group of Array.isArray(item && item.groups) ? item.groups : []) {
    for (const modifier of group.modifiers || []) {
      if (modifier && modifier.name) names.push(String(modifier.name));
    }
  }
  return [...new Set(names)];
}

function compactCatalog(items = []) {
  return items
    .filter((item) => item && item.name && item.available !== false && !item.deleted_at)
    .slice(0, 200)
    .map((item) => {
      const sizes = sizeNames(item);
      return [item.name, categoryName(item), sizes.join('/')].filter(Boolean).join(' | ');
    })
    .join('\n');
}

function pendingSummary(pending) {
  if (!pending || typeof pending !== 'object') return 'none';
  if (pending.kind === 'choose_item') {
    const options = (pending.options || []).map((option, index) => `${index + 1}. ${option.name}`);
    return `choose_item\n${options.join('\n')}`;
  }
  if (pending.kind === 'choose_size') return `choose_size for ${pending.itemId || 'the current dish'}`;
  if (pending.kind === 'choose_extra') return 'choose_extra';
  if (pending.kind === 'upsell') return 'upsell yes/no';
  if (pending.kind === 'checkout_type') return 'checkout delivery or takeaway';
  return String(pending.kind);
}

function parseInterpretPayload(raw) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      rewrite: String(parsed.rewrite || '').trim(),
      unsure: parsed.unsure === true,
    };
  } catch {
    return { rewrite: text, unsure: false };
  }
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Kashif interpret timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function messageText(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((part) => part && part.type === 'text')
      .map((part) => String(part.text || ''))
      .join('\n')
      .trim();
  }
  return '';
}

async function interpretVoiceOrder({ transcript, pending, items } = {}, deps = {}) {
  const spoken = rewriteSpokenOrder(transcript, pending);
  if (!spoken) return '';
  if (deps.interpretVoiceOrder && deps.interpretVoiceOrder !== interpretVoiceOrder) {
    return deps.interpretVoiceOrder({ transcript: spoken, pending, items }, deps);
  }
  if (!getLimits().enabled) return spoken;
  try {
    assertAllowed();
  } catch {
    return spoken;
  }

  const complete = deps.chatCompletion || chatCompletion;
  try {
    const result = await withTimeout(complete({
      task: 'reporting',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You rewrite a restaurant WhatsApp message into one short English order line.',
            'The guest may write or speak English or Urdu, including Urdu script.',
            'Reply with JSON only: {"rewrite":"...","unsure":false}.',
            'Use exact dish names from the menu. Never invent a dish.',
            'If the guest is choosing from numbered options, rewrite to that number.',
            'Allowed commands: MENU, BEST SELLERS, CART, CONFIRM, CANCEL, REPEAT, YES, NO, DELIVERY, TAKEAWAY.',
            'If the guest greets and also orders, rewrite only the order.',
            'If they ask delivery charges, hours, ETA, or the minimum order, copy the question into rewrite. Do not rewrite those questions to DELIVERY.',
            'If you cannot map the message onto the menu or a command, set unsure true and copy the transcript into rewrite.',
          ].join(' '),
        },
        {
          role: 'user',
          content: [
            `Transcript: ${stripVoicePrefix(transcript)}`,
            `Normalized: ${spoken}`,
            `Pending: ${pendingSummary(pending)}`,
            `Menu:\n${compactCatalog(items)}`,
          ].join('\n\n'),
        },
      ],
    }), INTERPRET_TIMEOUT_MS);
    const parsed = parseInterpretPayload(messageText(
      result && result.choices && result.choices[0] && result.choices[0].message
        ? result.choices[0].message.content
        : '',
    ));
    if (typeof deps.recordUse === 'function') await deps.recordUse();
    else await recordUse();
    if (!parsed || parsed.unsure || !parsed.rewrite) return spoken;
    return parsed.rewrite;
  } catch (err) {
    logger.warn('notifications.whatsapp.voice', 'Kashif could not rewrite a voice note', {
      error: err.message,
    });
    return spoken;
  }
}

module.exports = {
  INTERPRET_TIMEOUT_MS,
  compactCatalog,
  parseInterpretPayload,
  interpretVoiceOrder,
};
