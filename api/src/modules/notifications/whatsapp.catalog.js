'use strict';

/**
 * WhatsApp catalog loader.
 *
 * Prefer the restaurant delivery menu (`fn::delivery_menu()`), with menu price
 * overrides and availability filters. If that setting is unset, fall back to
 * the full live `menu_item` catalog so ordering does not go blank.
 */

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
    if (typeof value.toString === 'function') {
      const text = value.toString();
      if (text && text !== '[object Object]') return text;
    }
  }
  return String(value).trim();
}

function isSettingRow(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && !Array.isArray(value)
    && (value.key || value.id || (value.values && typeof value.values === 'object')),
  );
}

function settingOf(result) {
  if (!result) return null;
  if (Array.isArray(result)) {
    if (result.length === 0) return null;
    if (isSettingRow(result[0])) return result[0];
    return settingOf(result[0]);
  }
  if (result.result) return settingOf(result.result);
  return isSettingRow(result) ? result : null;
}

function menuOf(setting) {
  if (!setting) return null;
  const values = setting.values != null ? setting.values : setting.value;
  if (!values || typeof values !== 'object') return null;
  if (Array.isArray(values.items) || values.name || values.id) return values;
  return null;
}

function isActiveDish(dish, link) {
  if (!dish || typeof dish !== 'object') return false;
  if (dish.deleted_at) return false;
  if (dish.available === false) return false;
  if (link && link.active === false) return false;
  if (link && link.deleted_at) return false;
  return Boolean(String(dish.name || '').trim());
}

function allergensOf(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const item of value) {
    const text = String(item || '').trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

function flattenDeliveryMenu(settingResult) {
  const menu = menuOf(settingOf(settingResult));
  if (!menu) return [];
  const items = Array.isArray(menu.items) ? menu.items : [];
  const out = [];
  const seen = new Set();
  for (const link of items) {
    const dish = link && typeof link.menu_item === 'object' ? link.menu_item : (link && link.name ? link : null);
    if (!isActiveDish(dish, link && link.menu_item ? link : null)) continue;
    const id = recordKey(dish.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const price = Number(link && link.price != null ? link.price : dish.price);
    out.push({
      ...dish,
      id: dish.id,
      price: Number.isFinite(price) ? price : Number(dish.price || 0),
      description: String(dish.description || '').trim(),
      allergens: allergensOf(dish.allergens),
      allergensTagged: Array.isArray(dish.allergens),
      tax_mode: (link && link.tax_mode) || dish.tax_mode || 'exclusive',
      taxes: Array.isArray(link && link.taxes) && link.taxes.length ? link.taxes : (Array.isArray(dish.taxes) ? dish.taxes : []),
      menu_link: link && link.id ? link.id : null,
    });
  }
  return out;
}

function formatDishExtras(item = {}) {
  const parts = [];
  const description = String(item.description || '').trim();
  if (description) parts.push(description);
  const allergens = allergensOf(item.allergens);
  if (allergens.length) parts.push(`Allergens: ${allergens.join(', ')}`);
  return parts.join(' · ');
}

function formatMenuLine(item = {}) {
  const name = String(item.name || '').trim();
  if (!name) return '';
  const amount = Number(item.price);
  const price = Number.isFinite(amount) ? amount.toFixed(2).replace(/\.00$/, '') : '';
  const head = price ? `${name} — ${price}` : name;
  const extra = formatDishExtras(item);
  return extra ? `${head}\n  ${extra}` : head;
}

async function loadFallbackCatalog(client, { withTax = false, limit = 500 } = {}) {
  const fields = withTax
    ? 'id, name, price, available, deleted_at, categories, tax, workflow, stage_overrides, description, allergens, priority, position'
    : 'id, name, price, available, deleted_at, categories, description, allergens, priority, position';
  const fetch = withTax ? ' FETCH categories, tax, workflow' : ' FETCH categories';
  const items = rowsOf(await client.query(
    `SELECT ${fields} FROM menu_item WHERE deleted_at = none LIMIT $limit${fetch}`,
    { limit },
  )).map((item) => ({
    ...item,
    allergensTagged: Array.isArray(item && item.allergens),
  }));
  const categories = rowsOf(await client.query(
    'SELECT id, name, priority, show_in_menu, deleted_at FROM category WHERE deleted_at = none',
  ));
  return { items, categories, source: 'catalog' };
}

async function loadDeliveryCatalog(client) {
  try {
    const result = await client.query('RETURN fn::delivery_menu()');
    const items = flattenDeliveryMenu(result);
    if (items.length === 0) return null;
    const categories = [];
    const seen = new Set();
    for (const item of items) {
      for (const category of Array.isArray(item.categories) ? item.categories : []) {
        const key = recordKey(category && category.id != null ? category.id : category);
        if (!key || seen.has(key) || typeof category !== 'object') continue;
        seen.add(key);
        categories.push(category);
      }
    }
    return { items, categories, source: 'delivery_menu', menu: menuOf(settingOf(result)) };
  } catch {
    return null;
  }
}

async function loadWhatsappCatalog(client, options = {}) {
  const delivery = await loadDeliveryCatalog(client);
  if (delivery) return delivery;
  return loadFallbackCatalog(client, options);
}

module.exports = {
  rowsOf,
  recordKey,
  settingOf,
  flattenDeliveryMenu,
  formatDishExtras,
  formatMenuLine,
  loadFallbackCatalog,
  loadDeliveryCatalog,
  loadWhatsappCatalog,
  allergensOf,
};
