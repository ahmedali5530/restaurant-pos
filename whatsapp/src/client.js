'use strict';

const fs = require('fs');
const path = require('path');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const { handleInboundMessage } = require('./inbound');
const { clearStaleChromiumLocks } = require('./chromium-lock');
const { digitsOnly, resolveChatId } = require('./chat-id');

const AUTH_PATH = process.env.WHATSAPP_AUTH_PATH || path.resolve(__dirname, '../data/.wwebjs_auth');
const MAX_BACKOFF_MS = 60_000;

const state = {
  status: 'disconnected',
  qr: null,
  phone: null,
  pushname: null,
  lastError: null,
  reconnecting: false,
};

let client = null;
let starting = false;
let stopping = false;
let reconnectTimer = null;
let reconnectAttempt = 0;
let wantRunning = true;

function log(message, extra) {
  if (extra !== undefined) {
    console.log(`[whatsapp] ${message}`, extra);
  } else {
    console.log(`[whatsapp] ${message}`);
  }
}

function snapshot() {
  return {
    status: state.reconnecting && state.status === 'disconnected' ? 'reconnecting' : state.status,
    phone: state.phone,
    pushname: state.pushname,
    hasQr: Boolean(state.qr),
    lastError: state.lastError,
    reconnecting: state.reconnecting,
  };
}

function setStatus(status, error) {
  state.status = status;
  if (error) state.lastError = String(error);
  if (status === 'ready') state.lastError = null;
}

function clearReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  state.reconnecting = false;
}

function scheduleReconnect() {
  if (!wantRunning || stopping) return;
  clearReconnect();
  state.reconnecting = true;
  const delay = Math.min(MAX_BACKOFF_MS, 2000 * (2 ** reconnectAttempt));
  reconnectAttempt += 1;
  log(`reconnecting in ${delay}ms`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    void startClient().catch((err) => {
      state.lastError = err.message;
      scheduleReconnect();
    });
  }, delay);
}

function puppeteerOptions() {
  const executablePath = String(process.env.PUPPETEER_EXECUTABLE_PATH || '').trim() || undefined;
  return {
    headless: true,
    executablePath,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  };
}

async function destroyClient() {
  const current = client;
  client = null;
  if (!current) return;
  try {
    await current.destroy();
  } catch (err) {
    log('destroy failed', err.message);
  }
}

function attachHandlers(instance) {
  instance.on('qr', (qr) => {
    state.qr = qr;
    setStatus('qr');
    log('QR ready for pairing');
  });
  instance.on('authenticated', () => {
    state.qr = null;
    setStatus('connecting');
    log('authenticated');
  });
  instance.on('ready', () => {
    state.qr = null;
    state.phone = instance.info?.wid?.user || instance.info?.me?.user || null;
    state.pushname = instance.info?.pushname || null;
    reconnectAttempt = 0;
    clearReconnect();
    setStatus('ready');
    log(`ready as ${state.phone || 'unknown'}`);
  });
  instance.on('auth_failure', (message) => {
    state.qr = null;
    setStatus('auth_failure', message || 'auth_failure');
    log('auth failure', message);
  });
  instance.on('disconnected', (reason) => {
    state.qr = null;
    state.phone = null;
    state.pushname = null;
    setStatus('disconnected', reason || 'disconnected');
    log('disconnected', reason);
    if (wantRunning && !stopping) scheduleReconnect();
  });
  instance.on('message', (message) => {
    void handleInboundMessage(message);
  });
}

async function startClient() {
  if (starting) return snapshot();
  wantRunning = true;
  stopping = false;
  clearReconnect();
  starting = true;
  try {
    await destroyClient();
    fs.mkdirSync(AUTH_PATH, { recursive: true });
    const clearedLocks = clearStaleChromiumLocks(AUTH_PATH);
    if (clearedLocks) log('cleared stale Chromium profile lock');
    setStatus(state.qr ? 'qr' : 'connecting');
    const instance = new Client({
      authStrategy: new LocalAuth({ dataPath: AUTH_PATH }),
      puppeteer: puppeteerOptions(),
    });
    attachHandlers(instance);
    client = instance;
    await instance.initialize();
    return snapshot();
  } catch (err) {
    setStatus('disconnected', err.message);
    scheduleReconnect();
    throw err;
  } finally {
    starting = false;
  }
}

async function stopClient() {
  wantRunning = false;
  stopping = true;
  clearReconnect();
  await destroyClient();
  state.qr = null;
  setStatus('disconnected');
  stopping = false;
  return snapshot();
}

async function logoutClient() {
  wantRunning = false;
  stopping = true;
  clearReconnect();
  const current = client;
  if (current) {
    try {
      await current.logout();
    } catch (err) {
      log('logout failed', err.message);
    }
  }
  await destroyClient();
  try {
    fs.rmSync(AUTH_PATH, { recursive: true, force: true });
  } catch (err) {
    log('auth cleanup failed', err.message);
  }
  state.qr = null;
  state.phone = null;
  state.pushname = null;
  setStatus('disconnected');
  stopping = false;
  return snapshot();
}

async function sendText({ to, body }) {
  if (state.status !== 'ready' || !client) {
    const err = new Error('WhatsApp session is not ready');
    err.statusCode = 409;
    throw err;
  }
  const destination = digitsOnly(to);
  const text = String(body || '').trim();
  if (!destination) {
    const err = new Error('Missing destination number');
    err.statusCode = 400;
    throw err;
  }
  if (!text) {
    const err = new Error('Missing WhatsApp body');
    err.statusCode = 400;
    throw err;
  }
  const chatId = await resolveChatId(to, client);
  const sent = await client.sendMessage(chatId, text.slice(0, 4096));
  return {
    sid: sent?.id?._serialized || sent?.id?.id || null,
    to: destination,
  };
}

async function sendVoice({ to, audioBase64, mimeType }) {
  if (state.status !== 'ready' || !client) {
    const err = new Error('WhatsApp session is not ready');
    err.statusCode = 409;
    throw err;
  }
  const destination = digitsOnly(to);
  const data = String(audioBase64 || '').trim();
  if (!destination) {
    const err = new Error('Missing destination number');
    err.statusCode = 400;
    throw err;
  }
  if (!data) {
    const err = new Error('Missing WhatsApp voice audio');
    err.statusCode = 400;
    throw err;
  }
  const chatId = await resolveChatId(to, client);
  const media = new MessageMedia(mimeType || 'audio/ogg; codecs=opus', data, 'reply.ogg');
  const sent = await client.sendMessage(chatId, media, { sendAudioAsVoice: true });
  return {
    sid: sent?.id?._serialized || sent?.id?.id || null,
    to: destination,
  };
}

function getQr() {
  return state.qr;
}

module.exports = {
  snapshot,
  startClient,
  stopClient,
  logoutClient,
  sendText,
  sendVoice,
  getQr,
};
