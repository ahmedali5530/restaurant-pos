'use strict';

const express = require('express');
const {
  handleWebhook,
  handleOrderWebhook,
  getWebhookResult,
} = require('../controllers/webhooks.controller');
const { createSessionAuthMiddleware } = require('../lib/session-auth.middleware');

const router = express.Router();
const requireSession = createSessionAuthMiddleware();

// POS polls stored webhook results — require session JWT (no path token)
router.get('/:gateway/:orderKey', requireSession, getWebhookResult);

// Tokenized order webhook (M-Pesa / Telebirr CallBackURL)
router.post('/:gateway/:orderKey/:token', handleOrderWebhook);

// Legacy order webhook without token — rejected for token-required gateways
router.post('/:gateway/:orderKey', handleOrderWebhook);

router.post('/:gateway', handleWebhook);

module.exports = router;
