'use strict';

const GATEWAY_IDS = Object.freeze([
  'stripe',
  'paypal',
  'razorpay',
  'jazzcash',
  'mpesa',
  'telebirr',
  'nano',
]);

const GATEWAY_LABELS = Object.freeze({
  stripe: 'Stripe',
  paypal: 'PayPal',
  razorpay: 'Razorpay',
  jazzcash: 'JazzCash',
  mpesa: 'M-Pesa',
  telebirr: 'Telebirr',
  nano: 'Nano (XNO)',
});

const GATEWAY_SECRET_KEYS = Object.freeze({
  stripe: ['secret_key', 'webhook_secret'],
  paypal: ['client_secret', 'webhook_secret'],
  razorpay: ['secret_key', 'webhook_secret'],
  jazzcash: ['client_secret', 'integrity_salt', 'webhook_secret'],
  mpesa: ['client_secret', 'integrity_salt'],
  telebirr: ['client_secret', 'secret_key', 'webhook_secret'],
  nano: [],
});

const GATEWAY_CONFIG_KEYS = Object.freeze([
  'public_key',
  'secret_key',
  'webhook_secret',
  'client_id',
  'client_secret',
  'merchant_id',
  'integrity_salt',
]);

function normalizeGatewayId(value) {
  return String(value || '').trim().toLowerCase();
}

function isKnownGatewayId(value) {
  return GATEWAY_IDS.includes(normalizeGatewayId(value));
}

function paymentGatewaySettingKey(gatewayId) {
  return `payment_gateway_${normalizeGatewayId(gatewayId)}`;
}

function paymentProviderId(gatewayId) {
  return `provider:${normalizeGatewayId(gatewayId)}`;
}

const PAYMENT_GATEWAY_STATUS_KEY = 'payment_gateway_status';

module.exports = {
  GATEWAY_IDS,
  GATEWAY_LABELS,
  GATEWAY_SECRET_KEYS,
  GATEWAY_CONFIG_KEYS,
  PAYMENT_GATEWAY_STATUS_KEY,
  normalizeGatewayId,
  isKnownGatewayId,
  paymentGatewaySettingKey,
  paymentProviderId,
};
