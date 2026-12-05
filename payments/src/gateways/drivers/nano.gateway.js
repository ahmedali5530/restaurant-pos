'use strict';

const crypto = require('crypto');
const logger = require('../../lib/logger');
const { BaseGateway } = require('../base.gateway');
const { PaymentGateway, PaymentStatus, WebhookStatus } = require('../gateway.types');
const { getWebhookTokenSecret } = require('../../lib/intent.utils');
const { isValidNanoAddress } = require('../nano/nano.address');
const { amountToRaw, withUniqueTail, rawToXno, toRawBigInt } = require('../nano/nano.amount');
const { normalizeNodeUrl, checkNanoPayment } = require('../nano/nano.rpc');

const INTENT_TTL_MS = 30 * 60 * 1000;
/** Allow for clock skew between this server and the node when filtering history. */
const HISTORY_SKEW_MS = 5 * 60 * 1000;
const INTENT_PREFIX = 'xno1';

function getPaymentTypeId(payload) {
  const id = payload?.metadata?.paymentTypeId;
  if (!id) {
    throw new Error('metadata.paymentTypeId is required for Nano');
  }
  return String(id);
}

/**
 * Payment type config mapping (reuses the generic gateway_config keys):
 *   public_key  -> nano_ receive address (required)
 *   client_id   -> node RPC URL chosen by the merchant (required)
 *   merchant_id -> price of 1 XNO in the POS currency (required unless the
 *                  POS currency is XNO)
 * There is no private key: this gateway only reads the chain.
 */
function mapNanoCredentials(config) {
  const address = String(config?.public_key || '').trim();
  const nodeUrl = String(config?.client_id || '').trim();
  const xnoPrice = String(config?.merchant_id || '').trim() || null;

  if (!address || !nodeUrl) {
    throw new Error('Nano gateway config is incomplete. Set the receive address and node RPC URL on the payment type.');
  }
  if (!isValidNanoAddress(address)) {
    throw new Error('Nano receive address is not a valid nano_ address (bad format or checksum)');
  }

  return {
    address,
    nodeUrl: normalizeNodeUrl(nodeUrl),
    xnoPrice,
  };
}

/** Float amounts from the POS are fixed to 8 dp before exact decimal math. */
function amountInputToString(amount) {
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('amount must be a positive number');
    }
    return amount.toFixed(8);
  }
  return String(amount);
}

/**
 * Length-prefixed parts so Surreal ids that contain `:` cannot shift field
 * boundaries in the HMAC payload (e.g. payment_type:a + order:b vs payment_type:a:order + b).
 */
function signIntent(parts) {
  const payload = parts.map((part) => {
    const text = String(part);
    return `${Buffer.byteLength(text, 'utf8')}:${text}`;
  }).join('|');
  return crypto
    .createHmac('sha256', getWebhookTokenSecret())
    .update(`v1:nano:${payload}`)
    .digest('hex')
    .slice(0, 32);
}

/**
 * intentId = xno1.<expectedRaw>.<createdAtMs>.<hmac>. The HMAC binds the
 * expected amount to the payment type, order and receive address so a client
 * cannot lower the amount it asks the server to look for.
 */
function buildIntentId({ expectedRaw, createdAtMs, paymentTypeId, orderId, address }) {
  const sig = signIntent([paymentTypeId, orderId, address, expectedRaw, createdAtMs]);
  return `${INTENT_PREFIX}.${expectedRaw}.${createdAtMs}.${sig}`;
}

function parseIntentId(intentId, { paymentTypeId, orderId, address }) {
  const parts = String(intentId || '').split('.');
  if (parts.length !== 4 || parts[0] !== INTENT_PREFIX) {
    throw new Error('Invalid Nano intentId');
  }
  const [, expectedRaw, createdAtMs, sig] = parts;
  toRawBigInt(expectedRaw);
  if (!/^\d+$/.test(createdAtMs)) {
    throw new Error('Invalid Nano intentId');
  }
  const expected = signIntent([paymentTypeId, orderId, address, expectedRaw, createdAtMs]);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('Nano intentId signature mismatch');
  }
  return { expectedRaw, createdAtMs: Number(createdAtMs) };
}

function buildNanoUri(address, expectedRaw) {
  return `nano:${address}?amount=${expectedRaw}`;
}

class NanoGateway extends BaseGateway {
  constructor({ fetchImpl } = {}) {
    super(PaymentGateway.NANO);
    this.requiresPaymentTypeId = true;
    this.requiresIntentIdOnVerify = true;
    this.requiresServerConfig = true;
    this.fetchImpl = fetchImpl;
  }

  mapCredentials(config) {
    return mapNanoCredentials(config);
  }

  async loadCredentials(paymentTypeId) {
    const { loadPaymentTypeGatewayConfig } = require('../../lib/gateway-config.store');
    const { credentials } = await loadPaymentTypeGatewayConfig(paymentTypeId, this.name);
    return credentials;
  }

  async createIntent(payload) {
    const paymentTypeId = getPaymentTypeId(payload);
    const credentials = await this.loadCredentials(paymentTypeId);

    const baseRaw = amountToRaw({
      amount: amountInputToString(payload.amount),
      currency: payload.currency,
      xnoPrice: credentials.xnoPrice,
    });
    const { expectedRaw } = withUniqueTail(baseRaw);
    const expected = expectedRaw.toString();
    const createdAtMs = Date.now();
    const orderId = String(payload.orderId);
    const intentId = buildIntentId({
      expectedRaw: expected,
      createdAtMs,
      paymentTypeId,
      orderId,
      address: credentials.address,
    });
    const uri = buildNanoUri(credentials.address, expected);

    logger.info('nano', 'createIntent', {
      paymentTypeId,
      orderId,
      amount: payload.amount,
      currency: payload.currency,
      expectedRaw: expected,
    });

    return {
      gateway: this.name,
      intentId,
      paymentUrl: uri,
      clientToken: null,
      status: PaymentStatus.PENDING,
      expiresAt: new Date(createdAtMs + INTENT_TTL_MS).toISOString(),
      gatewayPayload: {
        address: credentials.address,
        amountRaw: expected,
        amountXno: rawToXno(expected),
        uri,
        xnoPrice: credentials.xnoPrice,
        currency: payload.currency,
        paymentTypeId,
      },
    };
  }

  async verify(payload) {
    const paymentTypeId = getPaymentTypeId(payload);
    const orderId = String(payload.orderId || payload.metadata?.orderId || '');
    const credentials = await this.loadCredentials(paymentTypeId);
    const { expectedRaw, createdAtMs } = parseIntentId(payload.intentId, {
      paymentTypeId,
      orderId,
      address: credentials.address,
    });

    const result = await checkNanoPayment({
      nodeUrl: credentials.nodeUrl,
      address: credentials.address,
      expectedRaw,
      notBeforeMs: createdAtMs - HISTORY_SKEW_MS,
      fetchImpl: this.fetchImpl,
    });

    if (result.error && !result.paid) {
      logger.warn('nano', 'node query failed', { paymentTypeId, message: result.error });
    }

    const expired = Date.now() > createdAtMs + INTENT_TTL_MS;
    return {
      gateway: this.name,
      // Not seeing a payment is "pending" (or "failed" once the intent expired);
      // a node error is never treated as paid.
      status: result.paid ? PaymentStatus.PAID : expired ? PaymentStatus.FAILED : PaymentStatus.PENDING,
      verifiedAt: new Date().toISOString(),
      reference: result.match ? result.match.hash : null,
      gatewayPayload: {
        address: credentials.address,
        expectedRaw,
        receivedRaw: result.match ? result.match.amount : null,
        blockHash: result.match ? result.match.hash : null,
        source: result.match ? result.match.source : null,
        matchedVia: result.match ? result.match.via : null,
        nodeError: result.error,
      },
    };
  }

  async handleWebhook(_payload) {
    // Nano has no provider webhooks; confirmation is by polling the node.
    return {
      gateway: this.name,
      status: WebhookStatus.IGNORED,
      eventType: 'unsupported',
      eventId: null,
      normalizedData: {},
      receivedAt: new Date().toISOString(),
    };
  }
}

module.exports = {
  NanoGateway,
  mapNanoCredentials,
  buildIntentId,
  parseIntentId,
  buildNanoUri,
};
