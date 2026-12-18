'use strict';

/**
 * HTTP client for POSR CRM license API (/api/v1/license).
 */

/** Default CRM request timeout so offline status can fall back to the disk cache. */
const DEFAULT_TIMEOUT_MS = 8_000;

function apiBaseUrl() {
  const raw = String(process.env.LICENSE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  return raw;
}

function isEnforcementEnabled() {
  return apiBaseUrl().length > 0;
}

function requestTimeoutMs() {
  const raw = Number(process.env.LICENSE_API_TIMEOUT_MS);
  if (Number.isFinite(raw) && raw >= 1_000) return Math.floor(raw);
  return DEFAULT_TIMEOUT_MS;
}

function endpoint(pathSuffix) {
  const base = apiBaseUrl();
  if (!base) {
    throw Object.assign(new Error('LICENSE_API_BASE_URL is not configured'), {
      code: 'not_configured',
      status: 503,
    });
  }
  return `${base}/api/v1/license${pathSuffix}`;
}

/**
 * @param {string} method
 * @param {string} pathSuffix
 * @param {Record<string, any>|null} body
 */
/**
 * @returns {Promise<{ data: any, serverDate: string|null }>}
 */
async function request(method, pathSuffix, body = null) {
  const url = endpoint(pathSuffix);
  const headers = { Accept: 'application/json' };
  const timeoutMs = requestTimeoutMs();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const init = { method, headers, signal: controller.signal };
  if (body != null) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(url, init);
  } catch (err) {
    const aborted = err?.name === 'AbortError' || controller.signal.aborted;
    throw Object.assign(
      new Error(
        aborted
          ? `License API timed out after ${timeoutMs}ms`
          : `License API unreachable: ${err.message || err}`
      ),
      {
        code: aborted ? 'timeout' : 'network_error',
        status: 503,
      }
    );
  } finally {
    clearTimeout(timer);
  }

  const serverDate = res.headers.get('date') || res.headers.get('Date') || null;

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw Object.assign(new Error('License API returned non-JSON'), {
        code: 'invalid_response',
        status: 502,
      });
    }
  }

  if (!res.ok) {
    const code = data?.error || 'api_error';
    const message = data?.message || `License API error (${res.status})`;
    throw Object.assign(new Error(message), {
      code,
      status: res.status,
      data,
      serverDate,
    });
  }

  return { data, serverDate };
}

async function fetchPublicKey() {
  const { data, serverDate } = await request('GET', '/public-key');
  return { ...data, serverDate };
}

async function activate({ license_key, license_secret, fingerprint, label }) {
  const { data, serverDate } = await request('POST', '/activate', {
    license_key,
    license_secret,
    fingerprint: fingerprint || undefined,
    label: label || undefined,
  });
  return { ...data, serverDate };
}

async function heartbeat(instanceToken) {
  const { data, serverDate } = await request('POST', '/heartbeat', {
    instance_token: instanceToken,
  });
  return { ...data, serverDate };
}

async function renew(instanceToken) {
  const { data, serverDate } = await request('POST', '/renew', {
    instance_token: instanceToken,
  });
  return { ...data, serverDate };
}

async function status({ instance_token, license_key } = {}) {
  const { data, serverDate } = await request('POST', '/status', {
    instance_token: instance_token || undefined,
    license_key: license_key || undefined,
  });
  return { ...data, serverDate };
}

module.exports = {
  apiBaseUrl,
  isEnforcementEnabled,
  fetchPublicKey,
  activate,
  heartbeat,
  renew,
  status,
};
