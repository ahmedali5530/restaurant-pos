#!/usr/bin/env node
/**
 * Generate Wave 11 locale JSON (10 languages) — feature gaps + how-tos.
 * Run: node docs-automation/generate-wave11-locales.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  WAVE11_EN,
  WAVE11_NEW_KEYS,
  WAVE11_EXPAND_KEYS,
} from './wave11-en-chapters.mjs';
import { WAVE11_HOWTO_EN, WAVE11_HOWTO_KEYS } from './wave11-howto-en.mjs';
import { WAVE11_T } from './wave11-translations.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCALES = path.resolve(__dirname, '../docs/user-guide/locales');
const LANGS = ['en', 'es', 'tr', 'pt-br', 'fr', 'nl', 'de', 'it', 'ar', 'ru'];
const OTHER_LANGS = LANGS.filter((l) => l !== 'en');

const ALL_NEW = [...WAVE11_NEW_KEYS, ...WAVE11_HOWTO_KEYS];
const ALL_EXPAND = WAVE11_EXPAND_KEYS;
const EN_SRC = { ...WAVE11_EN, ...WAVE11_HOWTO_EN };

function buildEnglishChapter(key, waveChapter, existing) {
  if (ALL_NEW.includes(key)) {
    return {
      title: waveChapter.title,
      intro: waveChapter.intro,
      sections: waveChapter.sections,
    };
  }

  const base = existing
    ? structuredClone(existing)
    : { title: waveChapter.title || '', intro: waveChapter.intro || '', sections: [] };

  if (waveChapter.title) base.title = waveChapter.title;
  if (waveChapter.intro) base.intro = waveChapter.intro;

  const byId = new Map((base.sections || []).map((s) => [s.id, s]));
  for (const sec of waveChapter.sections || []) {
    if (!byId.has(sec.id)) {
      base.sections.push(sec);
      byId.set(sec.id, sec);
    }
  }
  return base;
}

function applyLangPack(chapter, pack) {
  if (!pack) return chapter;
  const out = structuredClone(chapter);
  if (pack.title) out.title = pack.title;
  if (pack.intro) out.intro = pack.intro;

  const tSections = pack.sections || {};
  out.sections = (out.sections || []).map((sec) => {
    const t = tSections[sec.id];
    if (!t) return sec;
    const merged = { ...sec };
    if (t.title) merged.title = t.title;
    if (t.intro !== undefined) merged.intro = t.intro;
    if (t.steps) merged.steps = t.steps;
    if (t.caption) merged.caption = t.caption;
    if (t.fields?.length) merged.fields = t.fields;
    if (t.note) merged.note = t.note;
    return merged;
  });
  return out;
}

for (const key of [...ALL_NEW, ...ALL_EXPAND]) {
  const wave = EN_SRC[key];
  if (!wave) continue;

  const enPath = path.join(LOCALES, 'en', `${key}.json`);
  let existing = null;
  if (ALL_EXPAND.includes(key) && fs.existsSync(enPath)) {
    existing = JSON.parse(fs.readFileSync(enPath, 'utf8'));
  }

  const enOut = buildEnglishChapter(key, wave, existing);
  fs.mkdirSync(path.dirname(enPath), { recursive: true });
  fs.writeFileSync(enPath, JSON.stringify(enOut, null, 2) + '\n');
}
console.log('generated en', ALL_NEW.length, 'new +', ALL_EXPAND.length, 'expand');

for (const lang of OTHER_LANGS) {
  const langPack = WAVE11_T[lang] || {};
  for (const key of [...ALL_NEW, ...ALL_EXPAND]) {
    const enPath = path.join(LOCALES, 'en', `${key}.json`);
    if (!fs.existsSync(enPath)) continue;
    const enChapter = JSON.parse(fs.readFileSync(enPath, 'utf8'));
    const out = applyLangPack(enChapter, langPack[key]);
    const dest = path.join(LOCALES, lang, `${key}.json`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, JSON.stringify(out, null, 2) + '\n');
  }
  console.log('generated', lang);
}

console.log('Wave 11 locales done.');
