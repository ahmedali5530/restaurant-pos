'use strict';

/**
 * Seconds in a GATEWAY_JWT_TTL value, read the way `jose` reads it for
 * `setExpirationTime` ("7d", "12 hours", "1w", "90 mins", "1.5h", ...), so the
 * `expiresIn` we report matches the `exp` claim actually signed.
 */

const DEFAULT_TTL_SECONDS = 7 * 24 * 60 * 60;

const MINUTE = 60;
const HOUR = MINUTE * 60;
const DAY = HOUR * 24;
const WEEK = DAY * 7;
const YEAR = DAY * 365.25;

const JOSE_PERIOD =
  /^(\+|-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;

function parseTtlSeconds(ttl) {
  if (!ttl) return DEFAULT_TTL_SECONDS;
  const text = String(ttl).trim();
  // Bare number of seconds (kept from the original parser).
  if (/^\d+$/.test(text)) return Number(text);

  const m = JOSE_PERIOD.exec(text);
  if (!m || (m[4] && m[1])) return DEFAULT_TTL_SECONDS;

  const value = parseFloat(m[2]);
  const unit = m[3].toLowerCase();
  let seconds;
  if (unit === 's' || unit === 'sec' || unit === 'secs' || unit === 'second' || unit === 'seconds') {
    seconds = Math.round(value);
  } else if (unit === 'm' || unit === 'min' || unit === 'mins' || unit === 'minute' || unit === 'minutes') {
    seconds = Math.round(value * MINUTE);
  } else if (unit === 'h' || unit === 'hr' || unit === 'hrs' || unit === 'hour' || unit === 'hours') {
    seconds = Math.round(value * HOUR);
  } else if (unit === 'd' || unit === 'day' || unit === 'days') {
    seconds = Math.round(value * DAY);
  } else if (unit === 'w' || unit === 'week' || unit === 'weeks') {
    seconds = Math.round(value * WEEK);
  } else {
    seconds = Math.round(value * YEAR);
  }

  if (m[1] === '-' || (m[4] && m[4].toLowerCase() === 'ago')) return -seconds;
  return seconds;
}

module.exports = { parseTtlSeconds, DEFAULT_TTL_SECONDS };
