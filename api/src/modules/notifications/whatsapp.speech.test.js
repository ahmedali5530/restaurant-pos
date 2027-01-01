'use strict';

/**
 * Spoken WhatsApp order rewrites for TinyASR transcripts.
 *
 *   bun test src/modules/notifications/whatsapp.speech.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rewriteSpokenOrder, choiceIndexOf } = require('./whatsapp.speech');
const { parseInterpretPayload } = require('./whatsapp.voice.interpret');

test('rewrites spoken piece counts onto catalog pc names', () => {
  assert.equal(rewriteSpokenOrder('chicken wings six piece please'), 'chicken wings 6pc please');
  assert.equal(rewriteSpokenOrder('[voice] garlic bread 4 pieces'), 'garlic bread 4pc');
  assert.equal(rewriteSpokenOrder('Chicken Wings 6PC'), 'Chicken Wings 6PC');
});

test('rewrites a numbered choice from a spoken ordinal', () => {
  const pending = {
    kind: 'choose_item',
    options: [{ name: 'Chicken Wings 4PC' }, { name: 'Chicken Wings 6PC' }],
  };
  assert.equal(choiceIndexOf('Second one.', 2), 2);
  assert.equal(rewriteSpokenOrder('Second one.', pending), '2');
  assert.equal(rewriteSpokenOrder('the first one', pending), '1');
});

test('rewrites spoken menu and checkout phrases', () => {
  assert.equal(rewriteSpokenOrder('show me the menu'), 'MENU');
  assert.equal(rewriteSpokenOrder("that's all"), 'CONFIRM');
  assert.equal(rewriteSpokenOrder('what do you recommend'), 'BEST SELLERS');
});

test('parses a Kashif JSON rewrite', () => {
  assert.deepEqual(parseInterpretPayload('{"rewrite":"Chicken Wings 6PC","unsure":false}'), {
    rewrite: 'Chicken Wings 6PC',
    unsure: false,
  });
});
