'use strict';

/**
 * Delivery settings, payment-type tax, and WhatsApp cart totals.
 *
 * Tax follows POS payment: exclusive lines take the selected payment type tax,
 * inclusive lines keep the tax already inside the menu price.
 */

const { getClient } = require('../../lib/surreal-client');

function rowsOf(result) {
  const first = Array.isArray(result) ? result[0] : result;
  if (Array.isArray(first)) return first;
  if (first && Array.isArray(first.result)) return first.result;
  return [];
}

function recordKey(value) {
  if (value == null) return '';
  if (typeof value === 'object') {
    if (value.tb && value.id != null) {
      const id = typeof value.id === 'object' && value.id.id != null ? value.id.id : value.id;
      return `${value.tb}:${id}`;
    }
    if (value.id != null) return recordKey(value.id);
  }
  return String(value).trim();
}

function recordRaw(value) {
  const key = recordKey(value);
  return key.includes(':') ? key.split(':').slice(1).join(':') : key;
}

function money(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '0';
  return amount.toFixed(2).replace(/\.00$/, '');
}

function roundMoney(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function appTimeZone() {
  return String(process.env.APP_TIMEZONE || process.env.VITE_APP_TIMEZONE || 'Asia/Karachi').trim() || 'Asia/Karachi';
}

function zonedParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: appTimeZone(),
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const pick = (type) => (parts.find((part) => part.type === type) || {}).value || '';
  return {
    weekday: pick('weekday'),
    date: `${pick('year')}-${pick('month')}-${pick('day')}`,
    minutes: Number(pick('hour')) * 60 + Number(pick('minute')),
  };
}

function minutesOf(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function inWindow(nowMinutes, start, end, nextDay) {
  const from = minutesOf(start);
  const to = minutesOf(end);
  if (from == null || to == null) return true;
  if (nextDay || to <= from) return nowMinutes >= from || nowMinutes < to;
  return nowMinutes >= from && nowMinutes < to;
}

function timingFor(timing, when = zonedParts()) {
  const rows = Array.isArray(timing) ? timing : [];
  return rows.find((row) => String(row && row.day_or_date) === when.date)
    || rows.find((row) => String(row && row.day_or_date) === when.weekday)
    || null;
}

function deliveryOpen(settings = {}, when = zonedParts()) {
  if (settings.enableDelivery === false) {
    return { open: false, reason: 'Delivery is turned off right now. Reply Takeaway to order for pickup.' };
  }
  const row = timingFor(settings.timing, when);
  if (!row) return { open: true, reason: '' };
  if (row.enable_delivery === false) {
    return { open: false, reason: 'Delivery is closed today. Reply Takeaway to order for pickup.' };
  }
  if (!inWindow(when.minutes, row.start_time, row.end_time, row.is_end_time_next_day)) {
    const hours = row.start_time && row.end_time ? ` Delivery hours today are ${row.start_time} to ${row.end_time}.` : '';
    return { open: false, reason: `Delivery is closed right now.${hours} Reply Takeaway, or message again during delivery hours.` };
  }
  return { open: true, reason: '' };
}

function settingValue(rows, key) {
  const row = (rows || []).find((item) => item && item.key === key);
  return row ? row.values : undefined;
}

function asNumber(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function asBool(value) {
  return value === true || value === 'true' || value === 1;
}

function taxesOf(item) {
  const raw = Array.isArray(item && item.taxes) ? item.taxes : (item && item.tax && typeof item.tax === 'object' ? [item.tax] : []);
  return raw
    .filter((tax) => tax && typeof tax === 'object' && Number.isFinite(Number(tax.rate)))
    .map((tax) => ({
      id: recordKey(tax.id),
      name: String(tax.name || 'Tax'),
      rate: Number(tax.rate || 0),
    }));
}

function taxModeOf(item) {
  return String((item && item.tax_mode) || 'exclusive') === 'inclusive' ? 'inclusive' : 'exclusive';
}

function lineBase(line) {
  const extras = (Array.isArray(line.modifiers) ? line.modifiers : [])
    .filter((modifier) => modifier && modifier.name !== line.sizeName)
    .reduce((sum, modifier) => sum + Number(modifier.price || 0) * Number(modifier.quantity || 1), 0);
  return (Number(line.unitPrice || 0) + extras) * Number(line.quantity || 1);
}

function menuTaxNote(items = []) {
  const modes = new Set((items || []).map((item) => taxModeOf(item)));
  if (modes.has('inclusive') && modes.has('exclusive')) {
    return 'Some menu prices include tax and some are without tax. Tax on prices without tax depends on the payment type.';
  }
  if (modes.has('inclusive')) return 'Menu prices include tax.';
  return 'Menu prices are without tax. Tax is added after you choose a payment type.';
}

function quoteCart(cart = [], items = [], { paymentTax = null, deliveryCharge = 0 } = {}) {
  const byId = new Map((items || []).map((item) => [recordKey(item.id), item]));
  let itemsTotal = 0;
  let inclusiveTax = 0;
  let exclusiveBase = 0;
  let inclusive = false;
  let exclusive = false;
  for (const line of cart) {
    const item = byId.get(recordKey(line.itemId)) || line;
    const base = lineBase(line);
    itemsTotal += base;
    const mode = taxModeOf({ tax_mode: line.taxMode || item.tax_mode });
    const taxes = taxesOf({ taxes: line.taxes || item.taxes, tax: item.tax });
    if (mode === 'inclusive') {
      inclusive = true;
      const rate = taxes.reduce((sum, tax) => sum + tax.rate, 0);
      if (rate > 0) inclusiveTax += base - (base / (1 + rate / 100));
    } else {
      exclusive = true;
      exclusiveBase += base;
    }
  }
  itemsTotal = roundMoney(itemsTotal);
  inclusiveTax = roundMoney(inclusiveTax);
  const rate = paymentTax ? Number(paymentTax.rate || 0) : 0;
  const exclusiveTax = paymentTax && rate > 0 ? roundMoney(exclusiveBase * rate / 100) : 0;
  const taxAmount = roundMoney(inclusiveTax + exclusiveTax);
  const delivery = roundMoney(deliveryCharge);
  const total = roundMoney(itemsTotal + exclusiveTax + delivery);
  return {
    itemsTotal,
    inclusiveTax,
    exclusiveTax,
    taxAmount,
    delivery,
    total,
    inclusive,
    exclusive,
    paymentTax: paymentTax || null,
  };
}

function formatQuote(quote, { paymentName = '' } = {}) {
  if (!quote) return '';
  const lines = [`Items — ${money(quote.itemsTotal)}`];
  if (quote.inclusive && quote.inclusiveTax > 0) {
    lines.push(`Tax included — ${money(quote.inclusiveTax)}`);
  }
  if (quote.paymentTax && quote.exclusive) {
    lines.push(`${quote.paymentTax.name} ${quote.paymentTax.rate}% — ${money(quote.exclusiveTax)}`);
  } else if (quote.exclusive && !quote.paymentTax) {
    lines.push('Tax on prices without tax is added after you choose a payment type.');
  }
  if (quote.delivery > 0) lines.push(`Delivery charges — ${money(quote.delivery)}`);
  lines.push(`Total — ${money(quote.total)}`);
  if (paymentName) lines.push(`Payment — ${paymentName}`);
  return lines.join('\n');
}

function paymentTaxOf(paymentType) {
  const tax = paymentType && paymentType.tax && typeof paymentType.tax === 'object' ? paymentType.tax : null;
  if (!tax || !Number.isFinite(Number(tax.rate))) return null;
  return { id: recordKey(tax.id), name: String(tax.name || 'Tax'), rate: Number(tax.rate || 0) };
}

function guestPaymentTypes(rows = []) {
  return (rows || []).filter((row) => {
    const name = String(row && row.name || '').trim();
    const type = String(row && row.type || '');
    if (!name) return false;
    if (/^(points|complimentary)$/i.test(name) || type === 'Points') return false;
    return true;
  }).map((row) => ({
    id: recordKey(row.id),
    name: String(row.name).trim(),
    type: String(row.type || ''),
    tax: paymentTaxOf(row),
  }));
}

function paymentPrompt(types = []) {
  const lines = types.map((type, index) => {
    const tax = type.tax ? ` — ${type.tax.name} ${type.tax.rate}%` : ' — no tax attached';
    return `${index + 1}. ${type.name}${tax}`;
  });
  return `How will you pay?\n${lines.join('\n')}\nReply with the number or the payment name.`;
}

function paymentOf(body, types = []) {
  const text = String(body || '').trim();
  if (!text || !types.length) return null;
  if (/^\d+$/.test(text)) return types[Number(text) - 1] || null;
  const needle = text.toLowerCase();
  return types.find((type) => type.name.toLowerCase() === needle)
    || types.find((type) => needle.includes(type.name.toLowerCase()))
    || null;
}

async function resolveDb(db) {
  if (db && typeof db.query === 'function') return db;
  return getClient();
}

async function loadCheckoutContext(db) {
  const client = await resolveDb(db);
  const first = async (key) => {
    const row = rowsOf(await client.query(
      `SELECT key, values FROM setting WHERE key = $key LIMIT 1`,
      { key },
    ))[0];
    return row ? row.values : undefined;
  };
  const menuId = await first('delivery_menu');
  const menuRaw = menuId ? recordRaw(menuId) : '';
  const links = menuRaw
    ? rowsOf(await client.query(
      `SELECT menu_item, tax_mode, taxes FROM menu_menu_item WHERE menu = type::record('menu', $menu) AND deleted_at = none FETCH taxes`,
      { menu: menuRaw },
    ))
    : [];
  const dishes = rowsOf(await client.query(
    `SELECT id, tax_mode, taxes, tax FROM menu_item WHERE deleted_at = none FETCH taxes, tax`,
  ));
  const taxByItem = new Map();
  for (const dish of dishes) {
    taxByItem.set(recordKey(dish.id), {
      tax_mode: dish.tax_mode || 'exclusive',
      taxes: taxesOf(dish),
    });
  }
  for (const link of links) {
    const id = recordKey(link.menu_item);
    if (!id) continue;
    const current = taxByItem.get(id) || { tax_mode: 'exclusive', taxes: [] };
    taxByItem.set(id, {
      tax_mode: link.tax_mode || current.tax_mode,
      taxes: taxesOf(link).length ? taxesOf(link) : current.taxes,
    });
  }
  const paymentRows = rowsOf(await client.query(
    `SELECT id, name, type, tax FROM payment_type FETCH tax`,
  ));
  return {
    enableDelivery: await first('enable_delivery').then((value) => (value == null ? true : asBool(value))),
    deliveryCharges: asNumber(await first('delivery_charges')),
    minimumOrder: asNumber(await first('minimum_order')),
    deliveryTime: asNumber(await first('delivery_time')),
    timing: await first('delivery_timing').then((value) => (Array.isArray(value) ? value : [])),
    paymentTypes: guestPaymentTypes(paymentRows),
    taxByItem,
  };
}

function applyTaxModes(items = [], taxByItem) {
  if (!taxByItem) return items;
  return items.map((item) => {
    const tax = taxByItem.get(recordKey(item.id));
    if (!tax) return { ...item, tax_mode: item.tax_mode || 'exclusive', taxes: taxesOf(item) };
    return { ...item, tax_mode: tax.tax_mode, taxes: tax.taxes };
  });
}

function deliveryStatusText(settings = {}) {
  const status = deliveryOpen(settings);
  if (!status.open) return status.reason;
  const bits = ['Delivery is available.'];
  if (settings.deliveryTime > 0) bits.push(`Delivery usually takes ${settings.deliveryTime} minutes.`);
  if (settings.deliveryCharges > 0) bits.push(`Delivery charges are ${money(settings.deliveryCharges)}.`);
  if (settings.minimumOrder > 0) bits.push(`Minimum delivery order is ${money(settings.minimumOrder)}.`);
  return bits.join(' ');
}

function channelPrompt(settings = {}) {
  const status = deliveryOpen(settings);
  if (!status.open) return `${status.reason}\nTakeaway is available. Reply Takeaway to order for pickup.`;
  return `${deliveryStatusText(settings)}\nIs this Delivery or Takeaway?`;
}

function hoursText(settings = {}, saved = '') {
  const open = deliveryOpen(settings);
  const when = zonedParts();
  const row = timingFor(settings.timing, when);
  const bits = [];
  if (saved) bits.push(saved);
  if (settings.enableDelivery === false) bits.push('Delivery is turned off.');
  else if (row) {
    bits.push(open.open
      ? `Delivery is open. Hours today: ${row.start_time} to ${row.end_time}.`
      : open.reason);
  } else if (!open.open) bits.push(open.reason);
  if (settings.deliveryTime > 0) bits.push(`Delivery usually takes ${settings.deliveryTime} minutes.`);
  if (settings.deliveryCharges > 0) bits.push(`Delivery charges are ${money(settings.deliveryCharges)}.`);
  if (settings.minimumOrder > 0) bits.push(`Minimum delivery order is ${money(settings.minimumOrder)}.`);
  return bits.join('\n');
}

module.exports = {
  deliveryOpen,
  deliveryStatusText,
  channelPrompt,
  menuTaxNote,
  quoteCart,
  formatQuote,
  paymentPrompt,
  paymentOf,
  paymentTaxOf,
  guestPaymentTypes,
  loadCheckoutContext,
  applyTaxModes,
  hoursText,
  taxModeOf,
  taxesOf,
  zonedParts,
};
