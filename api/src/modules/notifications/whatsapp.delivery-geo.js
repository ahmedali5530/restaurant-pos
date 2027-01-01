'use strict';

/**
 * Resolve a WhatsApp delivery drop from an address, pin, or maps URL,
 * then check it against Delivery → Areas polygons.
 */

const { getClient } = require('../../lib/surreal-client');
const { assertPublicHttpsUrl } = require('./safe-url');
const OpenLocationCode = require('./open-location-code');

const MAPS_HOST = /(^|\.)((google|googleusercontent)\.[a-z.]+|goo\.gl|g\.co|apple\.com)$/i;
const SHORT_MAPS_HOST = /(^|\.)(maps\.app\.goo\.gl|goo\.gl|g\.co)$/i;

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function mapsApiKey() {
  return String(process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
}

function toCoord(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function validPoint(lat, lng) {
  return lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
}

function pointOf(lat, lng) {
  const nextLat = toCoord(lat);
  const nextLng = toCoord(lng);
  return validPoint(nextLat, nextLng) ? { lat: nextLat, lng: nextLng } : null;
}

function extractUrls(text) {
  return String(text || '').match(/https?:\/\/[^\s]+/gi) || [];
}

function coordsFromMapsUrl(value) {
  let url;
  try {
    url = new URL(String(value || '').trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!MAPS_HOST.test(host) && host !== 'maps.apple.com') return null;
  let haystack = `${url.pathname}${url.search}${url.hash}`;
  try {
    haystack = decodeURIComponent(haystack.replace(/\+/g, ' '));
  } catch {
    haystack = haystack.replace(/\+/g, ' ');
  }
  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/,
    /(?:^|[/?&#])(?:q|query|ll|daddr|sll|center)=(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/i,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /\/(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)(?:\/|$|\?)/,
    /(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/,
  ];
  for (const pattern of patterns) {
    const match = haystack.match(pattern);
    const point = match ? pointOf(match[1], match[2]) : null;
    if (point) return { ...point, url: url.toString() };
  }
  const query = url.searchParams.get('q') || url.searchParams.get('address') || url.searchParams.get('daddr');
  return query ? { address: query, url: url.toString() } : { url: url.toString() };
}

function isShortMapsUrl(value) {
  try {
    return SHORT_MAPS_HOST.test(new URL(String(value || '')).hostname);
  } catch {
    return false;
  }
}

async function resolveShortMapsUrl(value, deps = {}) {
  const start = String(value || '').trim();
  if (!isShortMapsUrl(start)) return start;
  const assertUrl = deps.assertPublicHttpsUrl || assertPublicHttpsUrl;
  const fetchImpl = deps.fetch || fetch;
  let current = await assertUrl(start);
  for (let hop = 0; hop < 5; hop += 1) {
    const response = await fetchImpl(current, { method: 'GET', redirect: 'manual' });
    const location = response.headers && typeof response.headers.get === 'function'
      ? response.headers.get('location')
      : '';
    if (!location || response.status < 300 || response.status >= 400) break;
    const next = new URL(location, current).toString();
    current = await assertUrl(next);
    if (coordsFromMapsUrl(current) && (coordsFromMapsUrl(current).lat != null || coordsFromMapsUrl(current).address)) {
      return current;
    }
  }
  return current;
}

async function mapsRequest(params, deps = {}) {
  const key = mapsApiKey();
  if (!key) return null;
  const query = new URLSearchParams({ ...params, key });
  const url = `https://maps.googleapis.com/maps/api/geocode/json?${query.toString()}`;
  const fetchImpl = deps.fetch || fetch;
  const response = await fetchImpl(url, { redirect: 'error' });
  const payload = await response.json().catch(() => ({}));
  const first = Array.isArray(payload.results) ? payload.results[0] : null;
  if (!first || !first.geometry || !first.geometry.location) return null;
  const point = pointOf(first.geometry.location.lat, first.geometry.location.lng);
  if (!point) return null;
  return {
    ...point,
    address: String(first.formatted_address || '').trim(),
  };
}

const ADDRESS_STOP = new Set([
  'pakistan', 'pk', 'the', 'near', 'scheme', 'housing', 'block', 'commercial',
  'street', 'road', 'phase', 'society', 'town', 'colony',
]);

function normalizeAddressText(value) {
  return String(value || '')
    .replace(/[\u060C\u066B\u066C،٬]/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}

function addressTokens(text) {
  return normalizeAddressText(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function isGenericAddressQuery(query) {
  return addressTokens(query).every((token) => (
    ADDRESS_STOP.has(token)
    || /^(lahore|karachi|islamabad|rawalpindi|faisalabad|pakistan|pk)$/.test(token)
    || /^\d{4,}$/.test(token)
  ));
}

function addressQueries(text) {
  const normalized = normalizeAddressText(text);
  const parts = normalized.split(',').map((part) => part.trim()).filter(Boolean);
  const queries = [];
  const add = (query) => {
    const value = String(query || '').replace(/\s+/g, ' ').trim();
    if (value.length >= 8 && !isGenericAddressQuery(value) && !queries.includes(value)) queries.push(value);
  };
  add(normalized);
  for (let index = 1; index < parts.length; index += 1) {
    add(parts.slice(index).join(', '));
  }
  const city = parts.find((part) => /lahore|karachi|islamabad|rawalpindi|faisalabad/i.test(part))
    || parts[Math.max(0, parts.length - 2)]
    || '';
  const tokens = addressTokens(normalized).filter((token) => (
    token.length >= 2 && !ADDRESS_STOP.has(token) && token !== city.toLowerCase()
  ));
  if (tokens.length) add(`${tokens.join(' ')} ${city}`);
  const named = tokens.filter((token) => /[a-z]/i.test(token));
  const coded = tokens.filter((token) => /\d/.test(token));
  if (named.length) add(`${named.slice(-2).concat(coded.slice(-1)).join(' ')} ${city}`);
  if (named.length && coded.length) add(`${named[named.length - 1]} ${coded[coded.length - 1]} ${city}`);
  return queries.slice(0, 6);
}

async function nominatimSearch(query, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=pk&q=${encodeURIComponent(query)}`;
  const response = await fetchImpl(url, {
    redirect: 'error',
    headers: { 'User-Agent': 'POSR-WhatsApp-Delivery/1.0 (restaurant ordering)' },
  });
  const payload = await response.json().catch(() => []);
  return (Array.isArray(payload) ? payload : []).map((row) => ({
    lat: Number(row.lat),
    lng: Number(row.lon),
    address: String(row.display_name || '').trim(),
  })).filter((row) => pointOf(row.lat, row.lng));
}

async function pickBestPlace(candidates, address, deps = {}) {
  if (!candidates.length) return null;
  const loadAreas = deps.loadMapAreas || loadMapAreas;
  const loadCenter = deps.loadMapCenter || loadMapCenter;
  const areas = await loadAreas(deps.db).catch(() => []);
  const center = deps.reference || await loadCenter(deps.db).catch(() => ({ lat: 31.512196, lng: 74.322242 }));
  const wanted = new Set(addressTokens(address).filter((token) => token.length >= 2 && !ADDRESS_STOP.has(token)));
  const ranked = candidates.map((candidate) => {
    const haystack = addressTokens(candidate.address);
    const overlap = [...wanted].filter((token) => haystack.includes(token)).length;
    const inArea = areas.length ? pointInAreas(candidate.lat, candidate.lng, areas) : false;
    const distance = Math.hypot(candidate.lat - center.lat, candidate.lng - center.lng);
    return { ...candidate, overlap, inArea, distance };
  }).sort((left, right) => (
    right.overlap - left.overlap
    || Number(right.inArea) - Number(left.inArea)
    || left.distance - right.distance
  ));
  const best = ranked[0];
  return best ? { lat: best.lat, lng: best.lng, address: best.address } : null;
}

async function osmGeocode(address, deps = {}) {
  if (typeof deps.osmGeocode === 'function') return deps.osmGeocode(address);
  const candidates = [];
  for (const query of addressQueries(address)) {
    try {
      const rows = await nominatimSearch(query, deps);
      candidates.push(...rows);
      if (rows.some((row) => addressTokens(row.address).some((token) => addressTokens(address).includes(token) && token.length >= 4))) {
        break;
      }
    } catch {
      // Try the next simplified query if this lookup fails.
    }
  }
  return pickBestPlace(candidates, address, deps);
}

async function geocodeAddress(address, deps = {}) {
  if (typeof deps.geocodeAddress === 'function') return deps.geocodeAddress(address);
  const text = normalizeAddressText(address);
  if (text.length < 6) return null;
  const google = await mapsRequest({ address: text }, deps).catch(() => null);
  if (google) return google;
  return osmGeocode(text, deps);
}

async function osmReverseGeocode(lat, lng, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const response = await fetchImpl(url, {
    redirect: 'error',
    headers: { 'User-Agent': 'POSR-WhatsApp-Delivery/1.0 (restaurant ordering)' },
  });
  const payload = await response.json().catch(() => ({}));
  const point = pointOf(lat, lng);
  if (!point) return null;
  const address = String(payload.display_name || '').trim();
  return address ? { ...point, address } : null;
}

async function reverseGeocode(lat, lng, deps = {}) {
  if (typeof deps.reverseGeocode === 'function') return deps.reverseGeocode(lat, lng);
  const point = pointOf(lat, lng);
  if (!point) return null;
  const google = await mapsRequest({ latlng: `${point.lat},${point.lng}` }, deps).catch(() => null);
  if (google) return google;
  return osmReverseGeocode(point.lat, point.lng, deps).catch(() => null);
}

function normalizeAreaGeometry(area) {
  if (!area || typeof area !== 'object') return null;
  const candidate = area.type === 'Feature' && area.geometry ? area.geometry : (area.geometry || area);
  if (!candidate || typeof candidate !== 'object') return null;
  if ((candidate.type === 'Polygon' || candidate.type === 'MultiPolygon') && Array.isArray(candidate.coordinates)) {
    return { type: candidate.type, coordinates: candidate.coordinates };
  }
  if ((area.type === 'Polygon' || area.type === 'MultiPolygon') && Array.isArray(area.coordinates)) {
    return { type: area.type, coordinates: area.coordinates };
  }
  return null;
}

function pointInRing(lng, lat, ring = []) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const left = ring[i];
    const right = ring[j];
    if (!Array.isArray(left) || !Array.isArray(right) || left.length < 2 || right.length < 2) continue;
    const xi = Number(left[0]);
    const yi = Number(left[1]);
    const xj = Number(right[0]);
    const yj = Number(right[1]);
    const intersects = ((yi > lat) !== (yj > lat))
      && (lng < ((xj - xi) * (lat - yi)) / ((yj - yi) || Number.EPSILON) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng, lat, rings = []) {
  if (!rings.length || !pointInRing(lng, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i += 1) {
    if (pointInRing(lng, lat, rings[i])) return false;
  }
  return true;
}

function pointInAreas(lat, lng, areas = []) {
  const point = pointOf(lat, lng);
  if (!point) return false;
  for (const area of areas) {
    const geometry = normalizeAreaGeometry(area);
    if (!geometry) continue;
    if (geometry.type === 'Polygon' && pointInPolygon(point.lng, point.lat, geometry.coordinates)) return true;
    if (geometry.type === 'MultiPolygon') {
      for (const polygon of geometry.coordinates) {
        if (pointInPolygon(point.lng, point.lat, polygon)) return true;
      }
    }
  }
  return false;
}

async function loadMapAreas(db) {
  const client = db || await getClient();
  const rows = rowsOf(await client.query(
    `SELECT values FROM setting WHERE key = 'map_areas' LIMIT 1`,
  ));
  const values = rows[0] && rows[0].values;
  return Array.isArray(values) ? values : [];
}

async function loadMapCenter(db) {
  const client = db || await getClient();
  const rows = rowsOf(await client.query(
    `SELECT values FROM setting WHERE key = 'map_center' LIMIT 1`,
  ));
  const values = rows[0] && rows[0].values;
  return pointOf(values && values.lat, values && values.lng) || { lat: 31.512196, lng: 74.322242 };
}

function plusCodeOf(text) {
  const match = String(text || '').toUpperCase().match(/\b([23456789CFGHJMPQRVWX]{2,8}\+[23456789CFGHJMPQRVWX]{2,7})\b/);
  return match ? match[1] : '';
}

function pointFromPlusCode(code, reference) {
  const value = String(code || '').trim().toUpperCase();
  if (!value) return null;
  try {
    const full = OpenLocationCode.isFull(value)
      ? value
      : OpenLocationCode.recoverNearest(value, reference.lat, reference.lng);
    const area = OpenLocationCode.decode(full);
    return pointOf(area.latitudeCenter, area.longitudeCenter);
  } catch {
    return null;
  }
}

async function resolvePlusCode(text, deps = {}) {
  const code = plusCodeOf(text);
  if (!code) return null;
  const loadCenter = deps.loadMapCenter || loadMapCenter;
  const reference = deps.reference || await loadCenter(deps.db).catch(() => ({ lat: 31.512196, lng: 74.322242 }));
  return pointFromPlusCode(code, reference);
}

async function resolveMapsTarget(text, deps = {}) {
  for (const raw of extractUrls(text)) {
    const cleaned = raw.replace(/[),.;]+$/, '');
    let parsed = coordsFromMapsUrl(cleaned);
    if (!parsed) continue;
    if ((parsed.lat == null || parsed.address) && (isShortMapsUrl(cleaned) || parsed.lat == null)) {
      try {
        const resolved = await resolveShortMapsUrl(cleaned, deps);
        parsed = coordsFromMapsUrl(resolved) || parsed;
        if (parsed && parsed.lat == null && resolved !== cleaned) {
          parsed = { ...parsed, url: resolved };
        }
      } catch {
        // Keep the original URL parse if the short link cannot be resolved safely.
      }
    }
    if (parsed && (parsed.lat != null || parsed.address)) return parsed;
  }
  return null;
}

async function resolveDeliveryDrop({ text, location } = {}, deps = {}) {
  const locationText = String(text || '').match(/\[location\]\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i);
  const pin = (location && pointOf(location.lat ?? location.latitude, location.lng ?? location.longitude))
    || (locationText && pointOf(locationText[1], locationText[2]));
  if (pin) {
    const reversed = await reverseGeocode(pin.lat, pin.lng, deps).catch(() => null);
    return {
      lat: pin.lat,
      lng: pin.lng,
      address: String((reversed && reversed.address) || (location && (location.address || location.name)) || `${pin.lat}, ${pin.lng}`).trim(),
    };
  }

  const maps = await resolveMapsTarget(text, deps);
  if (maps && maps.lat != null) {
    const reversed = await reverseGeocode(maps.lat, maps.lng, deps).catch(() => null);
    return {
      lat: maps.lat,
      lng: maps.lng,
      address: String((reversed && reversed.address) || maps.address || `${maps.lat}, ${maps.lng}`).trim(),
    };
  }

  const plus = await resolvePlusCode((maps && maps.address) || text, deps);
  if (plus) {
    const reversed = await reverseGeocode(plus.lat, plus.lng, deps).catch(() => null);
    return {
      lat: plus.lat,
      lng: plus.lng,
      address: String((reversed && reversed.address) || text || `${plus.lat}, ${plus.lng}`).trim(),
    };
  }

  const addressText = String((maps && maps.address) || text || '').trim();
  if (addressText.length < 6) return { error: 'need_address' };
  const geocoded = await geocodeAddress(addressText, deps).catch(() => null);
  if (!geocoded) {
    return mapsApiKey() || deps.geocodeAddress
      ? { error: 'geocode_failed', address: addressText }
      : { error: 'need_pin', address: addressText };
  }
  return {
    lat: geocoded.lat,
    lng: geocoded.lng,
    address: String(addressText || geocoded.address).trim(),
  };
}

async function checkDeliveryDrop(drop, deps = {}) {
  if (!drop || drop.error) return drop;
  const loadAreas = deps.loadMapAreas || loadMapAreas;
  const areas = await loadAreas(deps.db).catch(() => []);
  if (!areas.length) return { ...drop, inArea: true, areasChecked: false };
  return {
    ...drop,
    inArea: pointInAreas(drop.lat, drop.lng, areas),
    areasChecked: true,
  };
}

module.exports = {
  mapsApiKey,
  pointOf,
  coordsFromMapsUrl,
  extractUrls,
  resolveShortMapsUrl,
  normalizeAddressText,
  addressQueries,
  geocodeAddress,
  reverseGeocode,
  normalizeAreaGeometry,
  pointInAreas,
  loadMapAreas,
  loadMapCenter,
  plusCodeOf,
  pointFromPlusCode,
  resolveDeliveryDrop,
  checkDeliveryDrop,
};
