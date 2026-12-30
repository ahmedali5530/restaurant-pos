'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.SURREAL_USER = process.env.SURREAL_USER || 'test';
process.env.SURREAL_PASS = process.env.SURREAL_PASS || 'test';
const { singleQueryParam } = require('./oauth.controller');

test('OAuth callback query helper rejects duplicated array params', () => {
  assert.equal(singleQueryParam('abc'), 'abc');
  assert.equal(singleQueryParam(['abc', 'def']), '');
  assert.equal(singleQueryParam(undefined), '');
});
