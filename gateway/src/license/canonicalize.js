'use strict';

/**
 * Canonical JSON matching POSR CRM LicenseSigner:
 * sorted object keys, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES, no pretty print.
 */

function isAssocArray(value) {
  if (!Array.isArray(value) || value.length === 0) return false;
  // PHP assoc detection: non-list keys. JSON objects become plain objects in JS,
  // so arrays from CRM payloads are always lists (features, etc.).
  return Object.keys(value).some((k, i) => String(i) !== k);
}

function sortKeys(data) {
  if (data === null || typeof data !== 'object') {
    return data;
  }
  if (Array.isArray(data)) {
    if (isAssocArray(data)) {
      const out = {};
      const keys = Object.keys(data).sort();
      for (const key of keys) {
        out[key] = sortKeys(data[key]);
      }
      return out;
    }
    return data.map((item) => sortKeys(item));
  }
  const out = {};
  for (const key of Object.keys(data).sort()) {
    const value = data[key];
    if (value !== null && typeof value === 'object') {
      out[key] = sortKeys(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

/**
 * @param {Record<string, any>} payload
 * @returns {string}
 */
function canonicalize(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('License payload must be an object');
  }
  return JSON.stringify(sortKeys(payload));
}

module.exports = {
  canonicalize,
  sortKeys,
};
