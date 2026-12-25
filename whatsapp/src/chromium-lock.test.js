'use strict';

/**
 * Stale Chromium profile locks after a sidecar container recreate.
 *
 *   bun test src/chromium-lock.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { lockIsStale, clearStaleChromiumLocks } = require('./chromium-lock');

function tempAuthDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'posr-wa-lock-'));
}

test('treats a lock from another container hostname as stale', () => {
  const dir = tempAuthDir();
  const session = path.join(dir, 'session');
  fs.mkdirSync(session);
  fs.symlinkSync('oldcontainer-1446', path.join(session, 'SingletonLock'));
  try {
    assert.equal(lockIsStale(path.join(session, 'SingletonLock'), 'newcontainer'), true);
    assert.equal(clearStaleChromiumLocks(dir, 'newcontainer'), 1);
    assert.throws(() => fs.readlinkSync(path.join(session, 'SingletonLock')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('keeps a lock owned by a live process on this host', () => {
  const dir = tempAuthDir();
  const session = path.join(dir, 'session');
  fs.mkdirSync(session);
  fs.symlinkSync(`${os.hostname()}-${process.pid}`, path.join(session, 'SingletonLock'));
  try {
    assert.equal(lockIsStale(path.join(session, 'SingletonLock')), false);
    assert.equal(clearStaleChromiumLocks(dir), 0);
    assert.equal(fs.readlinkSync(path.join(session, 'SingletonLock')), `${os.hostname()}-${process.pid}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
