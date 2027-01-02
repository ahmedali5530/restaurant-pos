'use strict';

/**
 * Best-seller / recommendation replies from paid-order quantities.
 * Does not call Kashif or any LLM.
 */

const { loadWhatsappCatalog, formatMenuLine, recordKey, rowsOf } = require('./whatsapp.catalog');

const BESTSELLER_LIMIT = 8;
const BESTSELLER_WINDOW_DAYS = 30;

function recommendIntentOf(body) {
  const text = String(body || '')
    .trim()
    .toLowerCase()
    .replace(/^[/#]+/, '')
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ');
  if (!text) return false;
  if (/\b(gluten|dairy|spicy|savory|savoury|without|less spicy|mild)\b/.test(text)) return false;
  if ([
    'best sellers',
    'bestsellers',
    'best-sellers',
    'best seller',
    'popular',
    'recommend',
    'recommendations',
    'what do you recommend',
    'what would you recommend',
    'what is popular',
    "what's popular",
    'whats popular',
    'what is recommended',
  ].includes(text)) return true;
  return /^(what('?s| is| are)? )?(your )?(best sellers?|bestsellers?|popular( dishes| items)?|recommendations?)\b/.test(text)
    || /\b(best sellers?|what do you recommend|what('?s| is) popular)\b/.test(text);
}

function sortByPriorityName(left, right) {
  const priority = Number(left && left.priority != null ? left.priority : 0)
    - Number(right && right.priority != null ? right.priority : 0);
  if (priority !== 0) return priority;
  return String((left && left.name) || '').localeCompare(String((right && right.name) || ''));
}

function rankBestsellers({ catalogItems = [], sales = [], limit = BESTSELLER_LIMIT } = {}) {
  const byId = new Map();
  for (const item of catalogItems) {
    const id = recordKey(item && item.id);
    if (id) byId.set(id, item);
  }
  const ranked = [];
  for (const row of sales) {
    const id = recordKey(row && (row.item || row.id));
    const item = byId.get(id);
    if (!item) continue;
    ranked.push({ item, qty: Number(row.qty || row.quantity || 0) });
  }
  ranked.sort((left, right) => right.qty - left.qty || sortByPriorityName(left.item, right.item));
  return ranked.slice(0, Math.max(1, limit)).map((row) => row.item);
}

function featuredDishes(catalogItems = [], limit = BESTSELLER_LIMIT) {
  return [...catalogItems]
    .filter((item) => item && item.available !== false && !item.deleted_at)
    .sort(sortByPriorityName)
    .slice(0, Math.max(1, limit));
}

function formatBestsellerReply(items = [], { featured = false } = {}) {
  if (!items.length) {
    return 'I do not have sales history or featured dishes to share yet. Reply MENU for the catalog.';
  }
  const title = featured
    ? 'These are featured dishes right now:'
    : 'Best sellers:';
  const lines = items.map((item, index) => `${index + 1}. ${formatMenuLine(item).replace('\n  ', ' — ')}`);
  return `${title}\n${lines.join('\n')}\n\nReply with a dish name to order.`;
}

async function loadPaidSales(client, { days = BESTSELLER_WINDOW_DAYS } = {}) {
  const windowDays = Math.max(1, Number(days) || BESTSELLER_WINDOW_DAYS);
  return rowsOf(await client.query(
    `SELECT item, math::sum(quantity) AS qty
     FROM order_item
     WHERE deleted_at = none
       AND is_refunded != true
       AND order.status = 'Paid'
       AND created_at > time::now() - ${windowDays}d
     GROUP BY item`,
  ));
}

async function loadBestsellerReply(db, deps = {}) {
  const getClient = deps.getClient || require('../../lib/surreal-client').getClient;
  const client = db || await getClient();
  const loadCatalog = deps.loadWhatsappCatalog || loadWhatsappCatalog;
  const catalog = await loadCatalog(client, { withTax: false });
  const items = Array.isArray(catalog.items) ? catalog.items : [];
  const loadSales = deps.loadPaidSales || ((database) => loadPaidSales(database));
  let sales = [];
  try {
    sales = await loadSales(client);
  } catch {
    sales = [];
  }
  const ranked = rankBestsellers({ catalogItems: items, sales });
  if (ranked.length) {
    return { featured: false, items: ranked, text: formatBestsellerReply(ranked, { featured: false }) };
  }
  const featured = featuredDishes(items);
  return { featured: true, items: featured, text: formatBestsellerReply(featured, { featured: true }) };
}

module.exports = {
  BESTSELLER_LIMIT,
  BESTSELLER_WINDOW_DAYS,
  recommendIntentOf,
  rankBestsellers,
  featuredDishes,
  formatBestsellerReply,
  loadPaidSales,
  loadBestsellerReply,
};
