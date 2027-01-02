'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  detectLanguage,
  splitLanguageRuns,
  voiceIdFor,
} = require('./tts');

test('detects Urdu script and English letters', () => {
  assert.equal(detectLanguage('آپ کا آرڈر تیار ہے۔'), 'ur');
  assert.equal(detectLanguage('Your order is ready.'), 'en');
  assert.equal(detectLanguage('OK'), 'en');
});

test('picks Fasih, Aegis, and Amy from language and gender', () => {
  assert.equal(voiceIdFor({ language: 'ur', gender: 'male' }), 'ur_PK-fasih-medium');
  assert.equal(voiceIdFor({ language: 'ur', gender: 'female' }), 'ur_PK-aegis_female-medium');
  assert.equal(voiceIdFor({ language: 'en', gender: 'female' }), 'en_US-amy-medium');
  assert.equal(voiceIdFor({ language: 'ur-PK', gender: 'FEMALE' }), 'ur_PK-aegis_female-medium');
});

test('splits mixed Urdu and English into voiced runs', () => {
  assert.deepEqual(
    splitLanguageRuns('آپ کا آرڈر ready ہے۔'),
    [
      { language: 'ur', text: 'آپ کا آرڈر' },
      { language: 'en', text: 'ready' },
      { language: 'ur', text: 'ہے۔' },
    ],
  );
});
