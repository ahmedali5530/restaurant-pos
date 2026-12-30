'use strict';

const fs = require('fs');
const path = require('path');

function hasDatabaseBackupAccess(roleModules) {
  if (!Array.isArray(roleModules)) return false;
  return roleModules.some((r) => {
    const s = String(r);
    return s === 'settings.database' || s === 'settings.*';
  });
}

function surrealHttpEndpoint(env = process.env) {
  const explicit =
    env.SURREAL_HTTP_ENDPOINT ||
    env.SURREAL_ENDPOINT ||
    '';
  if (String(explicit).trim()) {
    return String(explicit).trim().replace(/\/$/, '');
  }
  const ws = String(env.SURREAL_URL || 'ws://surrealdb:8000/rpc');
  return ws
    .replace(/^ws:/i, 'http:')
    .replace(/^wss:/i, 'https:')
    .replace(/\/rpc\/?$/i, '');
}

function maxUploadBytes(env = process.env) {
  const raw = Number(env.BACKUP_MAX_UPLOAD_BYTES);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return 512 * 1024 * 1024;
}

/**
 * Resolve the Surreal CLI used as a backup fallback.
 * Accepts either master-style `(env, existsSync)` or the desktop object form
 * `{ bin, execDir, entries, exists }`. Docker prefers SURREAL_BIN / known
 * install paths; desktop finds `posr-surreal*` beside the Node sidecar.
 */
function resolveSurrealBin(envOrInput = process.env, existsSync = fs.existsSync) {
  const isDesktopInput =
    envOrInput &&
    typeof envOrInput === 'object' &&
    (Object.prototype.hasOwnProperty.call(envOrInput, 'bin') ||
      Object.prototype.hasOwnProperty.call(envOrInput, 'execDir') ||
      Object.prototype.hasOwnProperty.call(envOrInput, 'entries'));

  if (isDesktopInput) {
    const input = envOrInput;
    const exists = input.exists || (() => false);
    const configured = String(input.bin || '').trim();
    if (configured && exists(configured)) {
      return configured;
    }
    const execDir = String(input.execDir || '').trim();
    const entries = input.entries || (() => []);
    let names = [];
    if (execDir) {
      try {
        names = entries(execDir) || [];
      } catch {
        names = [];
      }
    }
    const preferred = names.find((name) => /^posr-surreal/i.test(name))
      || names.find((name) => /^surreal([.-]|$)/i.test(name));
    if (preferred && execDir) {
      const full = path.join(execDir, preferred);
      if (exists(full)) return full;
    }
    return configured || 'surreal';
  }

  const env = envOrInput || process.env;
  const exists = typeof existsSync === 'function' ? existsSync : fs.existsSync;
  const candidates = [
    env.SURREAL_BIN,
    '/surreal',
    '/usr/local/bin/surreal',
    '/usr/bin/surreal',
  ].map((value) => String(value || '').trim()).filter(Boolean);
  for (const candidate of candidates) {
    if (exists(candidate)) return candidate;
  }

  const execDir = path.dirname(process.execPath);
  try {
    const names = fs.readdirSync(execDir);
    const preferred = names.find((name) => /^posr-surreal/i.test(name))
      || names.find((name) => /^surreal([.-]|$)/i.test(name));
    if (preferred) {
      const full = path.join(execDir, preferred);
      if (exists(full)) return full;
    }
  } catch {
    // ignore unreadable exec dir
  }

  return String(env.SURREAL_BIN || '').trim() || 'surreal';
}

module.exports = {
  hasDatabaseBackupAccess,
  surrealHttpEndpoint,
  maxUploadBytes,
  resolveSurrealBin,
};
