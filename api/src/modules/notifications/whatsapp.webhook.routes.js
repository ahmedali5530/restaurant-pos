'use strict';

/**
 * Public WhatsApp inbound routes — no POS session JWT.
 *
 *   POST /notifications/whatsapp/inbound          sidecar API key (Web)
 *   GET  /notifications/whatsapp/webhooks/meta    Meta verify token
 *   POST /notifications/whatsapp/webhooks/meta    X-Hub-Signature-256
 *   POST /notifications/whatsapp/webhooks/twilio  Twilio signature
 */

const express = require('express');
const {
  handleWebInbound,
  handleMetaVerify,
  handleMetaWebhook,
  handleTwilioWebhook,
} = require('./whatsapp.webhook.controller');

const router = express.Router();

router.post('/whatsapp/inbound', handleWebInbound);
router.get('/whatsapp/webhooks/meta', handleMetaVerify);
router.post('/whatsapp/webhooks/meta', handleMetaWebhook);
router.post(
  '/whatsapp/webhooks/twilio',
  express.urlencoded({ extended: false }),
  handleTwilioWebhook,
);

module.exports = { webhookRouter: router };
