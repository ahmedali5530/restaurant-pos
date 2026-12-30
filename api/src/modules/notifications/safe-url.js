'use strict';

const dns = require('dns').promises;

function ipv4FromHextets(hi, lo) {
  return [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff].join('.');
}

function expandIpv6(host) {
  if (!host || host.includes('.') || host.includes('%')) return null;
  const sides = host.split('::');
  if (sides.length > 2) return null;
  const parseSide = (side) => {
    if (!side) return [];
    return side.split(':').map((h) => {
      if (!/^[0-9a-f]{1,4}$/.test(h)) return NaN;
      return parseInt(h, 16);
    });
  };
  if (sides.length === 1) {
    const parts = parseSide(sides[0]);
    if (parts.length !== 8 || parts.some((n) => !Number.isInteger(n))) return null;
    return parts;
  }
  const left = parseSide(sides[0]);
  const right = parseSide(sides[1]);
  if (left.some((n) => !Number.isInteger(n)) || right.some((n) => !Number.isInteger(n))) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 0) return null;
  return [...left, ...Array(missing).fill(0), ...right];
}

function embeddedIPv4(host) {
  const dotted = /^(?:::ffff:|::|64:ff9b::)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(host);
  if (dotted) return dotted[1];
  const parts = expandIpv6(host);
  if (!parts) return null;
  if (parts[0] === 0x2002) return ipv4FromHextets(parts[1], parts[2]);
  if (
    parts[0] === 0 && parts[1] === 0 && parts[2] === 0 && parts[3] === 0
    && parts[4] === 0 && parts[5] === 0xffff
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }
  if (
    parts[0] === 0 && parts[1] === 0 && parts[2] === 0 && parts[3] === 0
    && parts[4] === 0xffff && parts[5] === 0
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }
  if (
    parts[0] === 0x64 && parts[1] === 0xff9b
    && parts[2] === 0 && parts[3] === 0 && parts[4] === 0 && parts[5] === 0
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }
  if (
    parts[0] === 0 && parts[1] === 0 && parts[2] === 0 && parts[3] === 0
    && parts[4] === 0 && parts[5] === 0
    && (parts[6] !== 0 || parts[7] !== 0)
  ) {
    return ipv4FromHextets(parts[6], parts[7]);
  }
  return null;
}

function isBlockedHostname(hostname) {
  const host = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');

  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === 'metadata' || host === 'metadata.google.internal' || host.endsWith('.internal')) {
    return true;
  }
  if (host === 'local' || host.endsWith('.local') || /\.localdomain[46]?$/.test(host)) return true;

  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split('.').map((p) => Number(p));
    if (parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }

  if (host.includes(':')) {
    const v4 = embeddedIPv4(host);
    if (v4) return isBlockedHostname(v4);
    if (host === '::1' || host === '::' || host === '0:0:0:0:0:0:0:1') return true;
    if (host.startsWith('fc') || host.startsWith('fd')) return true;
    if (host.startsWith('fe8') || host.startsWith('fe9') || host.startsWith('fea') || host.startsWith('feb')) {
      return true;
    }
    return false;
  }

  if (!host.includes('.')) return true;
  return false;
}

function hostOf(hostname) {
  return String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
}

function isLanAddress(hostname) {
  const host = hostOf(hostname);
  if (!host) return false;

  const v4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) ? host : embeddedIPv4(host);
  if (v4) {
    const parts = v4.split('.').map((p) => Number(p));
    if (parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }

  if (host.includes(':')) {
    if (host === '::1' || host === '::') return false;
    return host.startsWith('fc') || host.startsWith('fd');
  }
  return false;
}

function isBlockedLanName(hostname) {
  const host = hostOf(hostname);
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === 'metadata' || host === 'metadata.google.internal' || host.endsWith('.internal')) {
    return true;
  }
  return false;
}

function lanOptions(options = {}) {
  return {
    label: String(options.label || 'POSR SMS Gateway'),
    defaultPort: String(options.defaultPort || '8080'),
    targetHint: String(options.targetHint || 'the phone on the local network'),
    allowLoopback: options.allowLoopback === true,
  };
}

function isLoopbackHost(hostname) {
  const host = hostOf(hostname);
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === '::1' || host === '0:0:0:0:0:0:0:1') return true;
  const v4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) ? host : embeddedIPv4(host);
  if (!v4) return false;
  const first = Number(v4.split('.')[0]);
  return first === 127;
}

function coerceLanUrl(value, options) {
  const { label } = lanOptions(options);
  const text = String(value || '').trim();
  if (!text) {
    throw Object.assign(new Error(`${label} URL is required`), { statusCode: 400 });
  }
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`;
  try {
    return new URL(withScheme);
  } catch {
    throw Object.assign(new Error(`${label} URL is not a valid URL`), { statusCode: 400 });
  }
}

function originOf(url, defaultPort) {
  const host = url.hostname.includes(':') ? `[${url.hostname}]` : url.hostname;
  const port = url.port || defaultPort || '8080';
  return `${url.protocol}//${host}:${port}`;
}

function normalizeLanHttpUrl(value, options) {
  const opts = lanOptions(options);
  const url = coerceLanUrl(value, opts);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw Object.assign(new Error(`${opts.label} URL must use http or https`), { statusCode: 400 });
  }
  if (url.username || url.password) {
    throw Object.assign(new Error(`${opts.label} URL must not include credentials`), { statusCode: 400 });
  }
  const host = hostOf(url.hostname);
  if (opts.allowLoopback && isLoopbackHost(host)) {
    return originOf(url, opts.defaultPort);
  }
  if (isBlockedLanName(host)) {
    throw Object.assign(new Error(`${opts.label} URL must target ${opts.targetHint}`), { statusCode: 400 });
  }
  const looksLikeIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':');
  if (looksLikeIp && !isLanAddress(host)) {
    throw Object.assign(new Error(`${opts.label} URL must target a private LAN address`), { statusCode: 400 });
  }
  return originOf(url, opts.defaultPort);
}

async function assertLanHttpUrl(value, options) {
  const opts = lanOptions(options);
  const origin = normalizeLanHttpUrl(value, opts);
  const url = new URL(origin);
  if (opts.allowLoopback && isLoopbackHost(url.hostname)) return origin;
  if (isLanAddress(url.hostname)) return origin;
  let records = [];
  try {
    records = await dns.lookup(url.hostname, { all: true });
  } catch {
    throw Object.assign(new Error(`${opts.label} host could not be resolved`), { statusCode: 400 });
  }
  const allowed = (address) =>
    isLanAddress(address) || (opts.allowLoopback && isLoopbackHost(address));
  if (!records.length || records.some((record) => !allowed(record.address))) {
    throw Object.assign(new Error(`${opts.label} URL must target a private LAN address`), { statusCode: 400 });
  }
  return origin;
}

const WHATSAPP_LAN_OPTIONS = {
  label: 'WhatsApp Web gateway',
  defaultPort: '3144',
  targetHint: 'the WhatsApp sidecar on the local network',
  allowLoopback: true,
};

function normalizeHttpsUrl(value) {
  const text = String(value || '').trim();
  let url;
  try {
    url = new URL(text);
  } catch {
    throw Object.assign(new Error('Custom provider URL is not a valid URL'), { statusCode: 400 });
  }
  if (url.protocol !== 'https:') {
    throw Object.assign(new Error('Custom provider URL must use https'), { statusCode: 400 });
  }
  if (url.username || url.password) {
    throw Object.assign(new Error('Custom provider URL must not include credentials'), { statusCode: 400 });
  }
  if (isBlockedHostname(url.hostname)) {
    throw Object.assign(new Error('Custom provider URL must not target a private or local host'), { statusCode: 400 });
  }
  return url;
}

async function assertPublicHttpsUrl(value) {
  const url = normalizeHttpsUrl(value);
  let records = [];
  try {
    records = await dns.lookup(url.hostname, { all: true });
  } catch {
    throw Object.assign(new Error('Custom provider URL host could not be resolved'), { statusCode: 400 });
  }
  for (const record of records) {
    if (isBlockedHostname(record.address)) {
      throw Object.assign(new Error('Custom provider URL must not target a private or local host'), { statusCode: 400 });
    }
  }
  return url.toString();
}

module.exports = {
  isBlockedHostname,
  isLanAddress,
  normalizeHttpsUrl,
  assertPublicHttpsUrl,
  normalizeLanHttpUrl,
  assertLanHttpUrl,
  WHATSAPP_LAN_OPTIONS,
};
