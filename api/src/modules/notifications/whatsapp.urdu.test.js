'use strict';

/**
 * Urdu WhatsApp phrase mapping and reply localization.
 *
 *   bun test src/modules/notifications/whatsapp.urdu.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  hasUrduScript,
  rewriteUrduMessage,
  rewriteUrduOrder,
  localizeReply,
  replyLanguageOf,
} = require('./whatsapp.urdu');

test('detects Urdu script and leaves English unchanged', () => {
  assert.equal(hasUrduScript('مینو'), true);
  assert.equal(hasUrduScript('MENU'), false);
  assert.equal(rewriteUrduMessage('MENU'), 'MENU');
  assert.equal(replyLanguageOf('ہیلو'), 'ur');
  assert.equal(replyLanguageOf('hello'), 'en');
});

test('maps the typed Urdu phrases from the last WhatsApp chat', () => {
  assert.equal(rewriteUrduMessage('ہیلو'), 'hello');
  assert.equal(rewriteUrduMessage('مینو'), 'MENU');
  assert.equal(rewriteUrduMessage('ہیلپ'), 'HELP');
  assert.equal(rewriteUrduMessage('مینو دے دیں'), 'MENU');
  assert.equal(rewriteUrduMessage('کیا حال چال ہے بھائی ۔ ڈیلیوری ہو جائے گی؟'), 'DELIVERY');
  assert.equal(rewriteUrduMessage('DHA phase 7 میں ڈیلیوری چاہئے'), 'delivery DHA phase 7');
  assert.equal(
    rewriteUrduMessage('[voice] ہیلو ڈیلیوری چارجز کیا ہیں آپ کے؟'),
    'ہیلو ڈیلیوری چارجز کیا ہیں آپ کے؟',
  );
});

test('maps mixed Urdu voice requests for the menu and delivery', () => {
  assert.equal(rewriteUrduMessage('[voice] ہیلو مجھے جلدی سے مینیو شیئر کرو اپنا۔'), 'MENU');
  assert.equal(rewriteUrduMessage('[voice] Hello مجھے اپنا menu share کرو جلدی۔'), 'MENU');
  assert.equal(rewriteUrduMessage('[voice] میں نے ڈیلیوری کروانی ہے، مینیو دکھاؤ۔'), 'DELIVERY\nMENU');
});

test('keeps a named Urdu dish intact while rewriting a can-I-get ask', () => {
  assert.equal(
    rewriteUrduOrder('ہیلو، کیا مجھے ایک پالک پنیر مل سکتا ہے؟'),
    '1 palak paneer',
  );
  assert.doesNotMatch(rewriteUrduOrder('ہیلو، کیا مجھے ایک پالک پنیر مل سکتا ہے؟'), /\bor\b/);
});

test('maps short Urdu yes, no, and checkout words', () => {
  assert.equal(rewriteUrduMessage('ہاں'), 'YES');
  assert.equal(rewriteUrduMessage('نہیں'), 'NO');
  assert.equal(rewriteUrduMessage('ٹیک اوے'), 'TAKEAWAY');
  assert.equal(rewriteUrduMessage('کنفرم'), 'CONFIRM');
});

test('rewrites an Urdu multi-item order into English dish words', () => {
  assert.equal(
    rewriteUrduOrder('یار 2 زنگر برگر بھیج دو اور 2 فرائیز بھی۔ ساتھ 2 حالف لیٹر کولڈ ڈرنکس'),
    '2 zinger burger and 2 fries and 2 half litre cold drinks',
  );
});

test('rewrites a mixed Urdu-English salad and drink order', () => {
  assert.equal(
    rewriteUrduOrder('2 پالک پنیر، 2 ڈیپ sauce، 1 fresh salad or 1 1۔5 liter drink'),
    '2 palak paneer , 2 dip sauce , 1 fresh salad or 1 1.5 liter drink',
  );
});

test('localizes English bot copy into Urdu', () => {
  assert.match(localizeReply('Is this Delivery or Takeaway?', 'ur'), /ڈیلیوری/);
  assert.match(
    localizeReply('type HELP MENU HOURS or ORDER to start process', 'ur'),
    /مینو/,
  );
  assert.equal(localizeReply('Is this Delivery or Takeaway?', 'en'), 'Is this Delivery or Takeaway?');
  assert.match(localizeReply('These dishes fit a budget of 500:', 'ur'), /بجٹ/);
  assert.equal(rewriteUrduMessage('سب ایڈ کرو'), 'add all');
  assert.equal(rewriteUrduMessage('سب کو کارٹ میں ڈال دو'), 'add all');
  assert.match(localizeReply('Reply with a number, a dish name, or add all.', 'ur'), /سب ایڈ/);
});
