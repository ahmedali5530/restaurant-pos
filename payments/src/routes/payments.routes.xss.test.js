'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const http = require('node:http');

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

function get(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    }).on('error', reject);
  });
}

test('checkout stub escapes gateway and token before writing HTML', async () => {
  process.env.SURREAL_USER = process.env.SURREAL_USER || 'test';
  process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test';
  const router = require('./payments.routes');
  const app = express();
  app.use('/payments', router);
  const { server, port } = await listen(app);
  try {
    const payload = encodeURIComponent('<script>alert(1)</script>');
    const res = await get(port, `/payments/checkout/${payload}/${payload}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.includes('<script>alert(1)</script>'), false);
    assert.equal(res.body.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
