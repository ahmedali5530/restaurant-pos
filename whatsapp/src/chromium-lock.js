'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const LOCK_NAMES = ['SingletonLock', 'SingletonCookie', 'SingletonSocket'];

function processIsAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function lockTarget(lockPath) {
  try {
    return fs.readlinkSync(lockPath);
  } catch {
    return null;
  }
}

function lockIsStale(lockPath, hostname = os.hostname()) {
  if (!fs.existsSync(lockPath) && !lockTarget(lockPath)) return false;
  const target = lockTarget(lockPath);
  if (!target) return true;
  const match = String(target).match(/^(.*)-(\d+)$/);
  if (!match) return true;
  const host = match[1];
  const pid = Number(match[2]);
  if (host !== hostname) return true;
  return !processIsAlive(pid);
}

function removeLockFiles(dir) {
  for (const name of LOCK_NAMES) {
    const file = path.join(dir, name);
    try {
      fs.rmSync(file, { force: true });
    } catch {
      // A missing or busy lock file is handled on the next start attempt.
    }
  }
}

function dirHasLockFiles(dir) {
  return LOCK_NAMES.some((name) => {
    const file = path.join(dir, name);
    return fs.existsSync(file) || Boolean(lockTarget(file));
  });
}

function clearStaleChromiumLocks(authPath, hostname = os.hostname()) {
  const roots = [authPath, path.join(authPath, 'session')];
  let cleared = 0;
  for (const dir of roots) {
    if (!dirHasLockFiles(dir)) continue;
    const lockPath = path.join(dir, 'SingletonLock');
    if (!lockIsStale(lockPath, hostname) && (lockTarget(lockPath) || fs.existsSync(lockPath))) {
      continue;
    }
    removeLockFiles(dir);
    cleared += 1;
  }
  return cleared;
}

module.exports = {
  LOCK_NAMES,
  lockIsStale,
  clearStaleChromiumLocks,
};
