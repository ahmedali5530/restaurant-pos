'use strict';

const express = require('express');
const { getClient } = require('../surreal-client');
const service = require('./service');

const router = express.Router();

const WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 10_000;
const hits = new Map();
function publicLimit(maxPerMinute) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${ip}|${maxPerMinute}`;
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || now - entry.start > WINDOW_MS) {
      if (hits.size >= MAX_TRACKED_CLIENTS) {
        let evicted = 0;
        for (const existingKey of hits.keys()) {
          hits.delete(existingKey);
          if (++evicted >= Math.floor(MAX_TRACKED_CLIENTS / 2)) break;
        }
      }
      hits.set(key, { start: now, count: 1 });
      return next();
    }
    entry.count += 1;
    if (entry.count > maxPerMinute) {
      return res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment and try again.' });
    }
    return next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) if (now - entry.start > WINDOW_MS) hits.delete(key);
}, WINDOW_MS).unref();

function send(res, err) {
  const known = err instanceof service.FeedbackError;
  const status = known
    ? err.status
    : Number.isInteger(err.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 500;
  if (!known && status >= 500) console.error('[feedback]', err);
  return res.status(status).json({
    ok: false,
    error: known || status !== 500 ? err.message : 'Something went wrong. Please try again.',
    ...(known && err.code ? { code: err.code } : {}),
  });
}

const handle = (fn) => async (req, res) => {
  try {
    const db = await getClient();
    const data = await fn(db, req);
    res.set('Cache-Control', 'no-store');
    return res.json({ ok: true, ...data });
  } catch (err) {
    return send(res, err);
  }
};

router.get('/public/:token', publicLimit(60), handle((db, req) => service.getPublicForm(db, req.params.token)));
router.post('/public/:token', publicLimit(20), handle((db, req) => service.submitPublicForm(db, req.params.token, req.body || {})));

module.exports = router;
