'use strict';

/**
 * WhatsApp voice-note ingest: download, transcribe with TinyASR, optional TTS.
 * Ordering stays on the existing rule-based bot. Kashif may rewrite a
 * transcript onto a live dish name when the matcher cannot.
 */

const { assertPublicHttpsUrl, isLanAddress } = require('./safe-url');
const { getChannelTransportConfig } = require('./channel.store');
const { hasUrduScript } = require('./whatsapp.urdu');

const MAX_AUDIO_BYTES = 1_200_000;
const VOICE_FAIL_REPLY = 'I could not hear that voice note. Please type your order, or reply MENU.';
function asrBaseUrl() {
  return String(process.env.ASR_URL || 'http://asr:3145').trim().replace(/\/$/, '');
}

function assertAsrUrl(value) {
  let url;
  try {
    url = new URL(String(value || ''));
  } catch {
    throw new Error('TinyASR URL is not valid');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('TinyASR URL must use http or https');
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const allowed = host === 'localhost'
    || host === '127.0.0.1'
    || host === '::1'
    || host === 'asr'
    || host.endsWith('.local')
    || isLanAddress(host);
  if (!allowed) {
    throw new Error('TinyASR URL must stay on the LAN');
  }
  return `${url.protocol}//${url.host}`;
}

function languageFromLocale(value) {
  const raw = String(value || process.env.TINYASR_LANG || process.env.VITE_APP_LOCALE || 'en').trim().toLowerCase();
  if (!raw) return 'en';
  if (raw === 'auto') return 'auto';
  if (raw.startsWith('pt')) return 'pt';
  if (raw.startsWith('ur')) return 'ur';
  return raw.split(/[-_]/)[0] || 'en';
}

function transcribeLanguage(value) {
  if (value) return languageFromLocale(value);
  const configured = String(process.env.TINYASR_LANG || 'auto').trim().toLowerCase();
  // Default English still auto-detects so Urdu voice notes are not forced through the English model.
  if (!configured || configured === 'auto' || configured === 'en') return 'auto';
  return languageFromLocale(configured);
}

function decodeAudioBase64(value) {
  const text = String(value || '').replace(/^data:[^;]+;base64,/, '').trim();
  if (!text) return null;
  const buffer = Buffer.from(text, 'base64');
  if (!buffer.length) return null;
  if (buffer.length > MAX_AUDIO_BYTES) {
    const err = new Error('Voice note is too large');
    err.code = 'audio_too_large';
    throw err;
  }
  return buffer;
}

async function fetchBuffer(url, headers = {}) {
  const response = await fetch(url, { headers, redirect: 'error' });
  if (!response.ok) {
    throw new Error(`Media download failed (${response.status})`);
  }
  const array = await response.arrayBuffer();
  const buffer = Buffer.from(array);
  if (buffer.length > MAX_AUDIO_BYTES) {
    const err = new Error('Voice note is too large');
    err.code = 'audio_too_large';
    throw err;
  }
  return { buffer, mimeType: response.headers.get('content-type') || '' };
}

async function downloadMetaMedia({ mediaId, accessToken }) {
  const id = String(mediaId || '').trim();
  const token = String(accessToken || '').trim();
  if (!id || !token) throw new Error('Missing Meta media credentials');
  const meta = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: 'error',
  });
  const payload = await meta.json().catch(() => ({}));
  if (!meta.ok || !payload.url) {
    throw new Error(payload.error?.message || 'Meta media lookup failed');
  }
  await assertPublicHttpsUrl(payload.url);
  const downloaded = await fetchBuffer(payload.url, { Authorization: `Bearer ${token}` });
  return {
    buffer: downloaded.buffer,
    mimeType: payload.mime_type || downloaded.mimeType || 'audio/ogg',
  };
}

async function downloadTwilioMedia({ mediaUrl, accountSid, authToken }) {
  await assertPublicHttpsUrl(mediaUrl);
  const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  return fetchBuffer(mediaUrl, { Authorization: `Basic ${auth}` });
}

async function resolveInboundAudio(input = {}, config = {}, deps = {}) {
  if (input.audioBase64) {
    return {
      buffer: decodeAudioBase64(input.audioBase64),
      mimeType: String(input.mimeType || 'audio/ogg'),
    };
  }
  if (input.mediaId && (config.provider === 'meta' || input.provider === 'meta')) {
    const download = deps.downloadMetaMedia || downloadMetaMedia;
    return download({ mediaId: input.mediaId, accessToken: config.accessToken });
  }
  if (input.mediaUrl && (config.provider === 'twilio' || input.provider === 'twilio')) {
    const download = deps.downloadTwilioMedia || downloadTwilioMedia;
    return download({
      mediaUrl: input.mediaUrl,
      accountSid: config.accountSid,
      authToken: config.authToken,
    });
  }
  return null;
}

async function asrRequest(path, body, deps = {}) {
  const origin = (deps.assertAsrUrl || assertAsrUrl)(asrBaseUrl());
  const fetchImpl = deps.fetch || fetch;
  const response = await fetchImpl(`${origin}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    redirect: 'error',
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error || `ASR request failed (${response.status})`);
  }
  return payload;
}

async function transcribeOnce({ buffer, mimeType, language }, deps = {}) {
  const payload = await asrRequest('/transcribe', {
    audioBase64: buffer.toString('base64'),
    mimeType: mimeType || 'audio/ogg',
    language,
  }, deps);
  return String(payload.text || '').trim();
}

function preferUrduTranscript(autoText, urduText) {
  const auto = String(autoText || '').trim();
  const urdu = String(urduText || '').trim();
  if (hasUrduScript(auto)) return auto;
  if (hasUrduScript(urdu)) return urdu;
  return auto || urdu;
}

async function transcribeAudio({ buffer, mimeType, language }, deps = {}) {
  if (!buffer || !buffer.length) return '';
  const transcribe = deps.transcribeAudio;
  if (typeof transcribe === 'function' && transcribe !== transcribeAudio) {
    return transcribe({ buffer, mimeType, language });
  }
  const chosen = transcribeLanguage(language);
  const text = await transcribeOnce({ buffer, mimeType, language: chosen }, deps);
  if (chosen !== 'auto' || hasUrduScript(text)) return text;
  try {
    const urdu = await transcribeOnce({ buffer, mimeType, language: 'ur' }, deps);
    return preferUrduTranscript(text, urdu);
  } catch {
    return text;
  }
}

async function asrHealth(deps = {}) {
  try {
    const origin = (deps.assertAsrUrl || assertAsrUrl)(asrBaseUrl());
    const fetchImpl = deps.fetch || fetch;
    const response = await fetchImpl(`${origin}/health`, { redirect: 'error' });
    if (!response.ok) return { ok: false, tts: false };
    return await response.json();
  } catch {
    return { ok: false, tts: false };
  }
}

async function synthesizeSpeech(text, deps = {}) {
  const message = String(text || '').trim();
  if (!message) return null;
  if (typeof deps.synthesizeSpeech === 'function') {
    return deps.synthesizeSpeech(message);
  }
  const health = await asrHealth(deps);
  if (!health || health.tts !== true) return null;
  const payload = await asrRequest('/tts', {
    text: message.slice(0, 800),
    language: languageFromLocale(),
    gender: String(process.env.PIPER_GENDER || 'male').trim() || 'male',
  }, deps);
  if (!payload.audioBase64) return null;
  return {
    audioBase64: payload.audioBase64,
    mimeType: payload.mimeType || 'audio/ogg',
  };
}

async function prepareInboundVoice(input = {}, deps = {}) {
  const getConfig = deps.getChannelTransportConfig || getChannelTransportConfig;
  const config = deps.config || await getConfig('whatsapp');
  const audio = await resolveInboundAudio(input, config || {}, deps);
  if (!audio || !audio.buffer) {
    return { ok: false, reason: 'missing_audio' };
  }
  try {
    const text = await transcribeAudio({
      buffer: audio.buffer,
      mimeType: audio.mimeType,
      language: input.language,
    }, deps);
    if (!text) return { ok: false, reason: 'empty_transcript', fromVoice: true };
    return { ok: true, text, fromVoice: true };
  } catch (err) {
    return { ok: false, reason: err.code || 'transcribe_failed', error: err.message, fromVoice: true };
  }
}

module.exports = {
  MAX_AUDIO_BYTES,
  VOICE_FAIL_REPLY,
  languageFromLocale,
  transcribeLanguage,
  preferUrduTranscript,
  assertAsrUrl,
  decodeAudioBase64,
  downloadMetaMedia,
  downloadTwilioMedia,
  resolveInboundAudio,
  transcribeAudio,
  synthesizeSpeech,
  asrHealth,
  prepareInboundVoice,
};
