'use strict';

/**
 * Tests for the Nano (XNO) receive-only gateway: address checksum, raw
 * amount math and the node-response matcher.
 *
 * Run from the payments service directory:
 *   node --test src/gateways/nano/nano.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

const { blake2b } = require('./blake2b');
const { decodeNanoAddress, isValidNanoAddress } = require('./nano.address');
const {
  RAW_PER_XNO,
  TAIL_MODULUS,
  xnoToRaw,
  rawToXno,
  amountToRaw,
  withUniqueTail,
} = require('./nano.amount');
const { amountPaysIntent, findMatchingPayment, checkNanoPayment, normalizeNodeUrl } = require('./nano.rpc');

// Genesis account; its public key is published in the Nano docs.
const GENESIS = 'nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3';
const GENESIS_PUBKEY = 'E89208DD038FBB269987689621D52292AE9C35941A7484756ECCED92A65093BA';
const BURN = 'nano_1111111111111111111111111111111111111111111111111111hifc8npp';
const NODE = 'https://node.example.invalid/rpc';

// ---------------------------------------------------------------- blake2b

test('blake2b-512 matches the RFC 7693 "abc" vector', () => {
  const out = Buffer.from(blake2b(Buffer.from('abc'), 64)).toString('hex');
  assert.equal(
    out,
    'ba80a53f981c4d0d6a2797b69f12f6e94c212f14685ac4b74b12bb6fdbffa2d17d87c5392aab792dc252d5de4533cc9518d38aa8dbf1925ab92386edd4009923'
  );
});

test('blake2b-512 matches node:crypto across block boundaries', () => {
  for (const len of [0, 1, 32, 127, 128, 129, 256, 300]) {
    const data = crypto.randomBytes(len);
    assert.equal(
      Buffer.from(blake2b(data, 64)).toString('hex'),
      crypto.createHash('blake2b512').update(data).digest('hex'),
      `length ${len}`
    );
  }
});

// ---------------------------------------------------------------- address

test('valid address decodes to the expected public key', () => {
  const pk = decodeNanoAddress(GENESIS);
  assert.ok(pk);
  assert.equal(Buffer.from(pk).toString('hex').toUpperCase(), GENESIS_PUBKEY);
  assert.equal(isValidNanoAddress(BURN), true);
});

test('address with a bad checksum is rejected', () => {
  const bad = GENESIS.slice(0, -1) + (GENESIS.endsWith('3') ? '4' : '3');
  assert.equal(isValidNanoAddress(bad), false);
  // flip a character in the key part too
  const bad2 = GENESIS.replace('nano_3t6k', 'nano_3t6m');
  assert.equal(isValidNanoAddress(bad2), false);
});

test('address with a wrong prefix or malformed body is rejected', () => {
  assert.equal(isValidNanoAddress(GENESIS.replace('nano_', 'xrb_')), false);
  assert.equal(isValidNanoAddress(GENESIS.replace('nano_', 'ban_')), false);
  assert.equal(isValidNanoAddress(GENESIS.slice(5)), false);
  assert.equal(isValidNanoAddress(GENESIS.toUpperCase()), false);
  assert.equal(isValidNanoAddress(GENESIS + '1'), false);
  assert.equal(isValidNanoAddress(GENESIS.replace('t6k', 't0k')), false); // 0 not in alphabet
  assert.equal(isValidNanoAddress(null), false);
});

// ---------------------------------------------------------------- amounts

test('xno <-> raw conversion is exact string math', () => {
  assert.equal(RAW_PER_XNO, 10n ** 30n);
  assert.equal(xnoToRaw('1'), '1000000000000000000000000000000');
  assert.equal(xnoToRaw('0.1'), '100000000000000000000000000000');
  assert.equal(xnoToRaw('0.000000000000000000000000000001'), '1');
  assert.equal(xnoToRaw('133248297.920938463463374607431768211455'), '133248297920938463463374607431768211455');
  assert.equal(rawToXno('1'), '0.000000000000000000000000000001');
  assert.equal(rawToXno('1500000000000000000000000000000'), '1.5');
  assert.equal(rawToXno('123456789012345678901234567890123'), '123.456789012345678901234567890123');
  // 0.1 + 0.2 in raw is exactly 0.3 (no float drift)
  assert.equal(rawToXno((BigInt(xnoToRaw('0.1')) + BigInt(xnoToRaw('0.2'))).toString()), '0.3');
});

test('xno parsing rejects floats in exponent form, negatives and excess precision', () => {
  assert.throws(() => xnoToRaw('1e-30'));
  assert.throws(() => xnoToRaw('-1'));
  assert.throws(() => xnoToRaw('0.0000000000000000000000000000001')); // 31 dp
  assert.throws(() => rawToXno('1.5'));
});

test('fiat amount requires a merchant price and rounds up to whole raw', () => {
  assert.throws(() => amountToRaw({ amount: '10', currency: 'USD', xnoPrice: '' }), /XNO price/);
  // 10 USD at 1 XNO = 0.80 USD -> 12.5 XNO
  assert.equal(amountToRaw({ amount: '10', currency: 'USD', xnoPrice: '0.80' }), 12500000000000000000000000000000n);
  // 1 / 3 rounds up (ceil) instead of truncating
  assert.equal(amountToRaw({ amount: '1', currency: 'USD', xnoPrice: '3' }), 333333333333333333333333333334n);
  // XNO-denominated amounts need no price
  assert.equal(amountToRaw({ amount: '2.5', currency: 'XNO' }), 2500000000000000000000000000000n);
});

test('unique tail keeps the amount >= base and below base + 0.000001 XNO', () => {
  const base = 12500000000000000000000000000000n;
  const { expectedRaw, tail } = withUniqueTail(base);
  assert.ok(expectedRaw > base);
  assert.ok(expectedRaw < base + TAIL_MODULUS);
  assert.ok(tail >= 1n && tail < TAIL_MODULUS);
  assert.equal(expectedRaw % TAIL_MODULUS, tail);
  const second = withUniqueTail(base);
  assert.notEqual(second.expectedRaw, expectedRaw);
});

// ---------------------------------------------------------------- matcher

const EXPECTED = (12n * RAW_PER_XNO + 424242n).toString();

function historyResponse(account, items) {
  return { account, history: items };
}

function receiveItem(amount, extra = {}) {
  return {
    type: 'receive',
    account: BURN,
    amount: String(amount),
    local_timestamp: String(Math.floor(Date.now() / 1000)),
    height: '10',
    hash: 'A'.repeat(64),
    ...extra,
  };
}

test('amountPaysIntent: exact amount matches, underpay and wrong tail do not', () => {
  assert.equal(amountPaysIntent(EXPECTED, EXPECTED), true);
  assert.equal(amountPaysIntent((BigInt(EXPECTED) - 1n).toString(), EXPECTED), false);
  assert.equal(amountPaysIntent((BigInt(EXPECTED) + 1n).toString(), EXPECTED), false); // tail differs
  assert.equal(amountPaysIntent((BigInt(EXPECTED) + TAIL_MODULUS).toString(), EXPECTED), true); // overpay, same tail
  assert.equal(amountPaysIntent('not-a-number', EXPECTED), false);
});

test('findMatchingPayment ignores sends, other accounts and old blocks', () => {
  const now = Date.now();
  assert.equal(
    findMatchingPayment({
      address: GENESIS,
      expectedRaw: EXPECTED,
      history: historyResponse(GENESIS, [receiveItem(EXPECTED, { type: 'send' })]),
    }),
    null
  );
  assert.equal(
    findMatchingPayment({
      address: GENESIS,
      expectedRaw: EXPECTED,
      notBeforeMs: now + 60_000,
      history: historyResponse(GENESIS, [receiveItem(EXPECTED)]),
    }),
    null
  );
  assert.equal(
    findMatchingPayment({
      address: GENESIS,
      expectedRaw: EXPECTED,
      history: historyResponse(GENESIS, [receiveItem(EXPECTED, { confirmed: 'false' })]),
    }),
    null
  );
  // Missing timestamp must not match when a notBefore window is active.
  assert.equal(
    findMatchingPayment({
      address: GENESIS,
      expectedRaw: EXPECTED,
      notBeforeMs: now - 60_000,
      history: historyResponse(GENESIS, [receiveItem(EXPECTED, { local_timestamp: undefined })]),
    }),
    null
  );
});

function mockFetch(handler) {
  const calls = [];
  const fn = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, body });
    const out = await handler(body, url);
    if (out instanceof Error) throw out;
    const { status = 200, json } = out;
    return { ok: status >= 200 && status < 300, status, json: async () => json };
  };
  fn.calls = calls;
  return fn;
}

test('checkNanoPayment: matching receivable block -> paid', async () => {
  const fetchImpl = mockFetch((body) => {
    if (body.action === 'receivable') {
      return { json: { blocks: { ['B'.repeat(64)]: { amount: EXPECTED, source: BURN } } } };
    }
    return { json: historyResponse(GENESIS, '') };
  });
  const r = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl });
  assert.equal(r.paid, true);
  assert.equal(r.match.hash, 'B'.repeat(64));
  assert.equal(r.match.via, 'receivable');
  assert.equal(fetchImpl.calls[0].body.account, GENESIS);
  assert.equal(fetchImpl.calls[0].body.source, 'true');
});

test('checkNanoPayment: matching already-received block in account_history -> paid', async () => {
  const fetchImpl = mockFetch((body) => {
    if (body.action === 'receivable') return { json: { blocks: '' } };
    return { json: historyResponse(GENESIS, [receiveItem('5'), receiveItem(EXPECTED, { hash: 'C'.repeat(64) })]) };
  });
  const r = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl });
  assert.equal(r.paid, true);
  assert.equal(r.match.hash, 'C'.repeat(64));
  assert.equal(r.match.via, 'account_history');
});

test('checkNanoPayment: underpayment by 1 raw -> not paid', async () => {
  const under = (BigInt(EXPECTED) - 1n).toString();
  const fetchImpl = mockFetch((body) => {
    if (body.action === 'receivable') return { json: { blocks: { ['D'.repeat(64)]: { amount: under, source: BURN } } } };
    return { json: historyResponse(GENESIS, [receiveItem(under)]) };
  });
  const r = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl });
  assert.equal(r.paid, false);
});

test('checkNanoPayment: payment to a different destination -> not paid', async () => {
  const fetchImpl = mockFetch((body) => {
    if (body.action === 'receivable') return { json: { blocks: '' } };
    // node answers with another account's history
    return { json: historyResponse(BURN, [receiveItem(EXPECTED)]) };
  });
  const r = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl });
  assert.equal(r.paid, false);
});

test('checkNanoPayment: node errors -> not paid, error reported', async () => {
  const rpcError = mockFetch(() => ({ json: { error: 'Account not found' } }));
  const r1 = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl: rpcError });
  assert.equal(r1.paid, false);
  assert.match(r1.error, /Account not found/);

  const httpError = mockFetch(() => ({ status: 502, json: {} }));
  const r2 = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl: httpError });
  assert.equal(r2.paid, false);
  assert.match(r2.error, /HTTP 502/);

  const network = mockFetch(() => new Error('ECONNREFUSED'));
  const r3 = await checkNanoPayment({ nodeUrl: NODE, address: GENESIS, expectedRaw: EXPECTED, fetchImpl: network });
  assert.equal(r3.paid, false);
  assert.match(r3.error, /ECONNREFUSED/);
});

test('normalizeNodeUrl requires https and blocks private/local hosts', () => {
  assert.equal(normalizeNodeUrl('https://node.example.invalid/rpc'), 'https://node.example.invalid/rpc');
  assert.throws(() => normalizeNodeUrl('http://node.example.invalid/rpc'), /https/);
  assert.throws(() => normalizeNodeUrl('file:///etc/passwd'));
  assert.throws(() => normalizeNodeUrl('not a url'));
  assert.throws(() => normalizeNodeUrl('https://127.0.0.1/rpc'), /private or local/);
  assert.throws(() => normalizeNodeUrl('https://localhost/rpc'), /private or local/);
  assert.throws(() => normalizeNodeUrl('https://169.254.169.254/latest/meta-data'), /private or local/);
  assert.throws(() => normalizeNodeUrl('https://192.168.1.10/rpc'), /private or local/);
  assert.throws(() => normalizeNodeUrl('https://user:pass@node.example.invalid/rpc'), /credentials/);
});

test('normalizeNodeUrl blocks private IPv4 hidden in IPv6 literals and trailing-dot names', () => {
  for (const url of [
    'https://[::ffff:127.0.0.1]/rpc',
    'https://[::ffff:169.254.169.254]/latest/meta-data',
    'https://[::ffff:10.0.0.5]/rpc',
    'https://[::ffff:7f00:1]/rpc',
    'https://[::ffff:0:7f00:1]/rpc',
    'https://[::127.0.0.1]/rpc',
    'https://[::7f]/rpc',
    'https://[64:ff9b::a9fe:a9fe]/rpc',
    'https://[64:ff9b::7f]/rpc',
    'https://[2002:7f00:1::1]/rpc',
    'https://[2002:a9fe:a9fe::1]/rpc',
    'https://localhost./rpc',
    'https://metadata.google.internal./computeMetadata/v1',
    'https://metadata/latest',
    'https://printer.local/rpc',
  ]) {
    assert.throws(() => normalizeNodeUrl(url), /private or local/, url);
  }
  // Public addresses in the same shapes stay allowed.
  assert.equal(normalizeNodeUrl('https://[::ffff:8.8.8.8]/rpc'), 'https://[::ffff:808:808]/rpc');
  assert.equal(normalizeNodeUrl('https://[2001:db8::1]/rpc'), 'https://[2001:db8::1]/rpc');
  assert.equal(normalizeNodeUrl('https://[2002:808:808::1]/rpc'), 'https://[2002:808:808::1]/rpc');
  assert.equal(normalizeNodeUrl('https://node.example.invalid./rpc'), 'https://node.example.invalid./rpc');
});

test('normalizeNodeUrl blocks hosts-file loopback aliases and single-label names', () => {
  for (const url of [
    // Docker's container /etc/hosts maps these to ::1.
    'https://ip6-localhost/rpc',
    'https://ip6-loopback/rpc',
    // RHEL/Fedora /etc/hosts maps these to 127.0.0.1 / ::1.
    'https://localhost4/rpc',
    'https://localhost6/rpc',
    'https://localhost4.localdomain4/rpc',
    'https://localhost6.localdomain6./rpc',
    // Single-label names only resolve via hosts files, search domains or a
    // container network (e.g. docker-compose service names).
    'https://surrealdb:8000/rpc',
  ]) {
    assert.throws(() => normalizeNodeUrl(url), /private or local/, url);
  }
  assert.equal(normalizeNodeUrl('https://rpc.nano.to/'), 'https://rpc.nano.to/');
});

// ---------------------------------------------------------------- driver

test('NanoGateway: create -> verify round trip with signed intentId', async () => {
  process.env.PAYMENT_WEBHOOK_TOKEN_SECRET = 'test-secret';
  const { NanoGateway, mapNanoCredentials } = require('../drivers/nano.gateway');

  assert.throws(() => mapNanoCredentials({ public_key: GENESIS.replace('nano_', 'xrb_'), client_id: NODE }), /valid nano_/);
  const credentials = mapNanoCredentials({ public_key: GENESIS, client_id: NODE, merchant_id: '0.80' });

  let paidAmount = null;
  const fetchImpl = mockFetch((body) => {
    if (body.action === 'receivable') {
      return { json: { blocks: paidAmount ? { ['E'.repeat(64)]: { amount: paidAmount, source: BURN } } : '' } };
    }
    return { json: historyResponse(GENESIS, '') };
  });
  const gw = new NanoGateway({ fetchImpl });
  gw.loadCredentials = async () => credentials;

  const intent = await gw.createIntent({
    gateway: 'nano',
    amount: 10,
    currency: 'USD',
    orderId: 'order:1',
    metadata: { paymentTypeId: 'payment_type:x' },
  });
  const expected = intent.gatewayPayload.amountRaw;
  assert.ok(BigInt(expected) > 12500000000000000000000000000000n);
  assert.ok(BigInt(expected) < 12500000000000000000000000000000n + TAIL_MODULUS);
  assert.equal(intent.paymentUrl, `nano:${GENESIS}?amount=${expected}`);

  const verifyPayload = { gateway: 'nano', intentId: intent.intentId, orderId: 'order:1', metadata: { paymentTypeId: 'payment_type:x' } };
  assert.equal((await gw.verify(verifyPayload)).status, 'pending');

  paidAmount = expected;
  const paid = await gw.verify(verifyPayload);
  assert.equal(paid.status, 'paid');
  assert.equal(paid.reference, 'E'.repeat(64));

  // A client cannot lower the expected amount: tampered intentId is rejected.
  const parts = intent.intentId.split('.');
  parts[1] = '1';
  await assert.rejects(gw.verify({ ...verifyPayload, intentId: parts.join('.') }), /signature/);

  // Length-prefixed HMAC: shifting `:` across paymentTypeId/orderId must not verify.
  await assert.rejects(
    gw.verify({
      ...verifyPayload,
      orderId: '1',
      metadata: { paymentTypeId: 'payment_type:x:order' },
    }),
    /signature/
  );
});
