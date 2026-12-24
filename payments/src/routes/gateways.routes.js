'use strict';

const express = require('express');
const { createSessionAuthMiddleware } = require('../lib/session-auth.middleware');
const { sendSuccess, sendError } = require('../lib/response');
const { isKnownGatewayId, normalizeGatewayId } = require('../lib/gateway-ids');
const {
  listPublicGateways,
  toPublicGateway,
  loadEnabledMap,
  saveGatewaySettings,
  refreshPaymentGatewayStatus,
} = require('../lib/gateway-settings.store');

const router = express.Router();
const requireSession = createSessionAuthMiddleware();

router.get('/gateways', requireSession, async (req, res, next) => {
  try {
    const gateways = await listPublicGateways();
    sendSuccess(res, { gateways });
  } catch (err) {
    next(err);
  }
});

router.post('/gateways/status', requireSession, async (req, res, next) => {
  try {
    const status = await refreshPaymentGatewayStatus();
    sendSuccess(res, { status });
  } catch (err) {
    next(err);
  }
});

router.get('/gateways/:gatewayId', requireSession, async (req, res, next) => {
  try {
    const gatewayId = normalizeGatewayId(req.params.gatewayId);
    if (!isKnownGatewayId(gatewayId)) {
      return sendError(res, 404, `Unsupported payment gateway: ${req.params.gatewayId}`);
    }
    const gateway = await toPublicGateway(gatewayId, await loadEnabledMap());
    sendSuccess(res, gateway);
  } catch (err) {
    next(err);
  }
});

router.put('/gateways/:gatewayId', requireSession, async (req, res, next) => {
  try {
    const gatewayId = normalizeGatewayId(req.params.gatewayId);
    if (!isKnownGatewayId(gatewayId)) {
      return sendError(res, 404, `Unsupported payment gateway: ${req.params.gatewayId}`);
    }
    const gatewayConfig = req.body?.gatewayConfig;
    if (gatewayConfig != null && (typeof gatewayConfig !== 'object' || Array.isArray(gatewayConfig))) {
      return sendError(res, 400, 'gatewayConfig must be a JSON object');
    }
    const mode = req.body?.mode;
    if (mode != null && mode !== 'sandbox' && mode !== 'live') {
      return sendError(res, 400, 'mode must be sandbox or live');
    }
    const gateway = await saveGatewaySettings(gatewayId, {
      mode,
      gatewayConfig: gatewayConfig || {},
    });
    sendSuccess(res, gateway);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
