'use strict';

const fs = require('fs');
const path = require('path');

const URDU_CHAR = /[\u0600-\u06FF]/;
const LATIN_CHAR = /[A-Za-z]/;

const VOICES = {
  ur: {
    male: 'ur_PK-fasih-medium',
    female: 'ur_PK-aegis_female-medium',
  },
  en: {
    male: 'en_US-amy-medium',
    female: 'en_US-amy-medium',
  },
};

function normalizeGender(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'female' || raw === 'f' || raw === 'aegis' || raw === 'amy') return 'female';
  return 'male';
}

function normalizeLanguage(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return '';
  if (raw.startsWith('ur')) return 'ur';
  if (raw.startsWith('en')) return 'en';
  return raw.split(/[-_]/)[0] || '';
}

function detectLanguage(text, fallback = 'en') {
  const value = String(text || '');
  let urdu = 0;
  let latin = 0;
  for (const char of value) {
    if (URDU_CHAR.test(char)) urdu += 1;
    else if (LATIN_CHAR.test(char)) latin += 1;
  }
  if (urdu > latin) return 'ur';
  if (latin > 0) return 'en';
  return normalizeLanguage(fallback) || 'en';
}

function scriptOf(char) {
  if (URDU_CHAR.test(char)) return 'ur';
  if (LATIN_CHAR.test(char)) return 'en';
  return '';
}

/** Split mixed Urdu/English so each run uses its own Piper voice. */
function splitLanguageRuns(text, fallback = 'en') {
  const value = String(text || '').trim();
  if (!value) return [];
  const runs = [];
  let currentLang = '';
  let buffer = '';

  const flush = () => {
    const piece = buffer.trim();
    if (piece) runs.push({ language: currentLang || detectLanguage(piece, fallback), text: piece });
    buffer = '';
  };

  for (const char of value) {
    const script = scriptOf(char);
    if (script && currentLang && script !== currentLang) {
      flush();
      currentLang = script;
    } else if (script && !currentLang) {
      currentLang = script;
    }
    buffer += char;
  }
  flush();
  return runs.length ? runs : [{ language: detectLanguage(value, fallback), text: value }];
}

function voiceIdFor({ language, gender, voice } = {}) {
  const requested = String(voice || '').trim();
  if (requested) return requested.replace(/\.onnx$/i, '');
  const lang = normalizeLanguage(language) === 'ur' ? 'ur' : 'en';
  const sex = normalizeGender(gender);
  return VOICES[lang][sex];
}

function resolveVoiceModel(voicesDir, voiceId) {
  const id = String(voiceId || '').replace(/\.onnx$/i, '');
  const model = path.join(voicesDir, `${id}.onnx`);
  const config = `${model}.json`;
  if (!fs.existsSync(model) || !fs.existsSync(config)) return null;
  return { id, model, config };
}

function listAvailableVoices(voicesDir) {
  return Object.values(VOICES)
    .flatMap((pair) => [pair.male, pair.female])
    .filter((id, index, all) => all.indexOf(id) === index)
    .filter((id) => resolveVoiceModel(voicesDir, id));
}

module.exports = {
  VOICES,
  detectLanguage,
  listAvailableVoices,
  normalizeGender,
  normalizeLanguage,
  resolveVoiceModel,
  splitLanguageRuns,
  voiceIdFor,
};
