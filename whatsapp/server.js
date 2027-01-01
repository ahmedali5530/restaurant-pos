'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '.env.local'), override: true });
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local'), override: true });

const express = require('express');
const cors = require('cors');
const { createHttpRateLimit } = require('./src/lib/http-rate-limit');
const {
  createCorsOriginDelegate,
  createApiKeyOrSessionMiddleware,
} = require('./src/lib/session-auth.middleware');
const session = require('./src/client');
const { errorText } = require('./src/inbound');

const app = express();
const PORT = Number(process.env.WHATSAPP_PORT || 3144);
const HOST = process.env.WHATSAPP_HOST || '0.0.0.0';

app.use(cors({ origin: createCorsOriginDelegate() }));
app.use(createHttpRateLimit({ limit: 600 }));
app.use(express.json({ limit: '4mb' }));

app.get('/health', (_req, res) => {
  const snap = session.snapshot();
  res.json({
    ok: true,
    service: 'posr-whatsapp-server',
    status: snap.status,
    phone: snap.phone,
  });
});

const requireAuth = createApiKeyOrSessionMiddleware();

app.get('/session', requireAuth, (_req, res) => {
  res.json({ ok: true, ...session.snapshot() });
});

app.get('/session/qr', requireAuth, (_req, res) => {
  const qr = session.getQr();
  if (!qr) {
    return res.status(404).json({ ok: false, error: 'QR is not available' });
  }
  res.json({ ok: true, qr, ...session.snapshot() });
});

app.post('/session/start', requireAuth, async (_req, res, next) => {
  try {
    const snap = await session.startClient();
    res.json({ ok: true, ...snap });
  } catch (err) {
    next(err);
  }
});

app.post('/session/logout', requireAuth, async (_req, res, next) => {
  try {
    const snap = await session.logoutClient();
    res.json({ ok: true, ...snap });
  } catch (err) {
    next(err);
  }
});

app.post('/messages/send', requireAuth, async (req, res, next) => {
  try {
    const result = await session.sendText({
      to: req.body?.to,
      body: req.body?.body ?? req.body?.message,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

app.post('/messages/send-voice', requireAuth, async (req, res, next) => {
  try {
    const result = await session.sendVoice({
      to: req.body?.to,
      audioBase64: req.body?.audioBase64,
      mimeType: req.body?.mimeType,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  const status = (err && err.statusCode) || 500;
  const error = errorText(err) || 'Unexpected server error';
  if (status >= 500) console.warn('[whatsapp] request failed', error);
  res.status(status).json({ ok: false, error });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`WhatsApp server listening on http://${HOST}:${PORT}`);
  if (!String(process.env.WHATSAPP_API_KEY || '').trim()) {
    console.warn('WHATSAPP_API_KEY is not set. Session and send routes require a POS session JWT.');
  }
  void session.startClient().catch((err) => {
    console.warn(`WhatsApp client start failed: ${err.message}`);
  });
});

function shutdown() {
  server.close(() => {
    void session.stopClient().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 4000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
