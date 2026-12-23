'use strict';

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return Array.isArray(result) ? result : [];
}

function recordId(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    if (value.tb && value.id != null) {
      const id = typeof value.id === 'object' && value.id.id != null ? value.id.id : value.id;
      return `${value.tb}:${id}`;
    }
    if (typeof value.toString === 'function') {
      const text = value.toString();
      if (text && text !== '[object Object]') return text;
    }
  }
  return String(value);
}

function asArray(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? '')
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function nowDate() {
  return new Date();
}

function asDate(value) {
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return nowDate();
  return parsed;
}

function appTimezone() {
  return String(process.env.APP_TIMEZONE || process.env.VITE_APP_TIMEZONE || 'Asia/Karachi').trim()
    || 'Asia/Karachi';
}

function zonedParts(date, timeZone = appTimezone()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  const weekdayMap = {
    Mon: 'mon',
    Tue: 'tue',
    Wed: 'wed',
    Thu: 'thu',
    Fri: 'fri',
    Sat: 'sat',
    Sun: 'sun',
  };
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: parts.hour === '24' ? 0 : Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: weekdayMap[parts.weekday] || String(parts.weekday || '').toLowerCase().slice(0, 3),
  };
}

function zonedOffsetMs(date, timeZone) {
  const parts = zonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - date.getTime();
}

function zonedMidnightUtc(year, month, day, timeZone = appTimezone()) {
  const utcGuess = Date.UTC(year, month - 1, day, 0, 0, 0);
  const first = new Date(utcGuess - zonedOffsetMs(new Date(utcGuess), timeZone));
  return new Date(utcGuess - zonedOffsetMs(first, timeZone));
}

function todayRangeUtc(date = new Date(), timeZone = appTimezone()) {
  const parts = zonedParts(date, timeZone);
  const start = zonedMidnightUtc(parts.year, parts.month, parts.day, timeZone);
  const next = new Date(start.getTime() + 36 * 60 * 60 * 1000);
  const nextParts = zonedParts(next, timeZone);
  const end = zonedMidnightUtc(nextParts.year, nextParts.month, nextParts.day, timeZone);
  return { start, end, parts };
}

function scheduleSlotKey(date = new Date(), timeZone = appTimezone()) {
  const parts = zonedParts(date, timeZone);
  const pad = (value) => String(value).padStart(2, '0');
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

function compareCursor(row, cursor) {
  const created = new Date(row.created_at).getTime();
  const last = new Date(cursor.last_created_at).getTime();
  if (created > last) return 1;
  if (created < last) return -1;
  const id = recordId(row.id);
  const lastId = String(cursor.last_id || '');
  if (!lastId) return 1;
  if (id > lastId) return 1;
  if (id < lastId) return -1;
  return 0;
}

module.exports = {
  rowsOf,
  recordId,
  asArray,
  nowDate,
  asDate,
  appTimezone,
  zonedParts,
  zonedMidnightUtc,
  todayRangeUtc,
  scheduleSlotKey,
  compareCursor,
};
