'use strict';

const crypto = require('crypto');

/** Gateways that embed an HMAC token in order-scoped webhook callback URLs. */
const WEBHOOK_TOKEN_REQUIRED_GATEWAYS = new Set(['mpesa', 'telebirr']);

function generateStrongToken(size = 32) {
  return crypto.randomBytes(size).toString('hex');
}

function normalizeBaseUrl(value) {
  return String(value || '').replace(/\/$/, '');
}

function getPaymentBaseUrl() {
  const base =
    process.env.PAYMENT_BASE_URL ||
    process.env.VITE_PAYMENT_SERVER_URL ||
    `http://localhost:${process.env.PAYMENT_PORT || 3134}`;

  return normalizeBaseUrl(base);
}

/**
 * Public URL gateways use for webhooks/callbacks (e.g. M-Pesa STK CallBackURL).
 * Set PAYMENT_CALLBACK_BASE_URL (or VITE_PAYMENT_CALLBACK_SERVER_URL) when the API
 * runs on localhost but callbacks must hit a reachable domain or IP.
 */
function getPaymentCallbackBaseUrl() {
  const callbackBase = String(
    process.env.PAYMENT_CALLBACK_BASE_URL ||
      process.env.VITE_PAYMENT_CALLBACK_SERVER_URL ||
      ''
  ).trim();
  if (callbackBase) {
    return normalizeBaseUrl(callbackBase);
  }
  return getPaymentBaseUrl();
}

function isLoopbackCallbackHost(baseUrl) {
  try {
    const host = new URL(baseUrl).hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === '[::1]'
    );
  } catch {
    return false;
  }
}

function isLocalhostCallbacksAllowed() {
  const flag = String(process.env.PAYMENT_ALLOW_LOCALHOST_CALLBACKS || '')
    .trim()
    .toLowerCase();
  return flag === 'true' || flag === '1' || flag === 'yes';
}

/**
 * Fail fast when M-Pesa/Telebirr would register an unreachable CallBackURL.
 */
function assertPublicCallbackBaseUrl(context = 'webhook callback') {
  if (isLocalhostCallbacksAllowed()) {
    return;
  }
  const base = getPaymentCallbackBaseUrl();
  if (isLoopbackCallbackHost(base)) {
    throw new Error(
      `${context}: callback base URL is loopback (${base}). ` +
        'Set PAYMENT_CALLBACK_BASE_URL (or VITE_PAYMENT_CALLBACK_SERVER_URL) to a public host, ' +
        'or set PAYMENT_ALLOW_LOCALHOST_CALLBACKS=true for tunnel/dev only.'
    );
  }
}

function normalizeOrderKey(orderId) {
  const text = String(orderId || '').trim();
  if (!text) {
    throw new Error('orderId is required for webhook callback URL');
  }
  return text.includes(':') ? text : `order:${text}`;
}

function getWebhookTokenSecret() {
  const dedicated = String(process.env.PAYMENT_WEBHOOK_TOKEN_SECRET || '').trim();
  if (dedicated) {
    return dedicated;
  }
  const jwtSecret = String(process.env.GATEWAY_JWT_SECRET || '').trim();
  if (jwtSecret) {
    return jwtSecret;
  }
  throw new Error(
    'PAYMENT_WEBHOOK_TOKEN_SECRET or GATEWAY_JWT_SECRET is required for webhook callback tokens'
  );
}

function requiresWebhookCallbackToken(gateway) {
  return WEBHOOK_TOKEN_REQUIRED_GATEWAYS.has(String(gateway || '').toLowerCase());
}

function buildWebhookCallbackToken(gateway, orderId) {
  const gatewayName = String(gateway || '').toLowerCase();
  const orderKey = normalizeOrderKey(orderId);
  const secret = getWebhookTokenSecret();
  return crypto
    .createHmac('sha256', secret)
    .update(`v1:${gatewayName}:${orderKey}`)
    .digest('hex');
}

function verifyWebhookCallbackToken(gateway, orderId, token) {
  const provided = String(token || '');
  if (!provided) {
    return false;
  }
  let expected;
  try {
    expected = buildWebhookCallbackToken(gateway, orderId);
  } catch {
    return false;
  }
  if (provided.length !== expected.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(Buffer.from(provided, 'utf8'), Buffer.from(expected, 'utf8'));
  } catch {
    return false;
  }
}

function buildGatewayWebhookCallbackUrl(gateway, orderId) {
  const gatewayName = String(gateway || '').toLowerCase();
  const orderKey = encodeURIComponent(normalizeOrderKey(orderId));
  const token = buildWebhookCallbackToken(gatewayName, orderId);
  return `${getPaymentCallbackBaseUrl()}/webhooks/${gatewayName}/${orderKey}/${token}`;
}

function buildMpesaWebhookCallbackUrl(orderId) {
  assertPublicCallbackBaseUrl('M-Pesa STK CallBackURL');
  return buildGatewayWebhookCallbackUrl('mpesa', orderId);
}

function buildTelebirrWebhookCallbackUrl(orderId) {
  assertPublicCallbackBaseUrl('Telebirr notifyUrl');
  return buildGatewayWebhookCallbackUrl('telebirr', orderId);
}

function buildCheckoutUrl(gateway, token) {
  return `${getPaymentBaseUrl()}/payments/checkout/${gateway}/${token}`;
}

function buildStripeWebhookCallbackUrl() {
  return `${getPaymentCallbackBaseUrl()}/webhooks/stripe`;
}

function buildPaypalWebhookCallbackUrl() {
  return `${getPaymentCallbackBaseUrl()}/webhooks/paypal`;
}

function buildRazorpayWebhookCallbackUrl() {
  return `${getPaymentCallbackBaseUrl()}/webhooks/razorpay`;
}

function buildJazzcashWebhookCallbackUrl() {
  return `${getPaymentCallbackBaseUrl()}/webhooks/jazzcash`;
}

function buildJazzcashReturnUrl() {
  return `${getPaymentBaseUrl()}/payments/checkout/jazzcash/return`;
}

module.exports = {
  generateStrongToken,
  getPaymentBaseUrl,
  getPaymentCallbackBaseUrl,
  isLoopbackCallbackHost,
  assertPublicCallbackBaseUrl,
  normalizeOrderKey,
  getWebhookTokenSecret,
  requiresWebhookCallbackToken,
  buildWebhookCallbackToken,
  verifyWebhookCallbackToken,
  buildGatewayWebhookCallbackUrl,
  buildMpesaWebhookCallbackUrl,
  buildTelebirrWebhookCallbackUrl,
  buildStripeWebhookCallbackUrl,
  buildPaypalWebhookCallbackUrl,
  buildRazorpayWebhookCallbackUrl,
  buildJazzcashWebhookCallbackUrl,
  buildJazzcashReturnUrl,
  buildCheckoutUrl,
  WEBHOOK_TOKEN_REQUIRED_GATEWAYS,
};
