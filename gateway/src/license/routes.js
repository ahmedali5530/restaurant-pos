'use strict';

const express = require('express');
const {
  buildStatus,
  activateLicense,
  runHeartbeat,
  runRenew,
  isEnforcementEnabled,
} = require('./service');
const { observeClock } = require('./clock');

const router = express.Router();

function sendError(res, err) {
  const status = Number(err?.status) || 500;
  return res.status(status).json({
    error: err?.code || 'server_error',
    message: err?.message || 'License error',
  });
}

router.get('/status', async (_req, res) => {
  try {
    const status = await buildStatus();
    return res.json(status);
  } catch (err) {
    return sendError(res, err);
  }
});

/** Clock watermark health (also embedded in /status). */
router.get('/clock', (_req, res) => {
  try {
    const clock = observeClock();
    return res.json(clock);
  } catch (err) {
    return sendError(res, err);
  }
});

router.post('/activate', async (req, res) => {
  try {
    if (!isEnforcementEnabled()) {
      return res.status(503).json({
        error: 'not_configured',
        message: 'LICENSE_API_BASE_URL is not configured',
      });
    }
    const status = await activateLicense({
      license_key: req.body?.license_key,
      license_secret: req.body?.license_secret,
      label: req.body?.label,
      fingerprint: req.body?.fingerprint,
    });
    return res.json(status);
  } catch (err) {
    return sendError(res, err);
  }
});

router.post('/heartbeat', async (_req, res) => {
  try {
    const status = await runHeartbeat();
    return res.json(status);
  } catch (err) {
    return sendError(res, err);
  }
});

router.post('/renew', async (_req, res) => {
  try {
    const status = await runRenew();
    return res.json(status);
  } catch (err) {
    return sendError(res, err);
  }
});

module.exports = router;
