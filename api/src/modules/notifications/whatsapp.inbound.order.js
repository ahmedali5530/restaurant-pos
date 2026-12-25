'use strict';

/**
 * WhatsApp dish ordering after MENU.
 *
 * Customers can type a dish and size, review CART, CONFIRM to place an
 * In Progress POS order, or CANCEL to clear the cart.
 */

const { getClient } = require('../../lib/surreal-client');
const { normalizeWhatsappPhone, recordRawId } = require('./whatsapp.inbound.store');

const ORDER_HINT = 'Reply with a dish and size, for example Chicken Fajita small. Reply CART to review, CONFIRM to place the order, or CANCEL to clear it.';
const SIZE_WORDS = [
  'small size',
  'medium size',
  'large size',
  'x-large size',
  'x large',
  'xlarge',
  'extra large',
  'small',
  'medium',
  'large',
  'family',
  'party',
  'xl',
];
const FILLER = /\b(please|pls|plz|thanks|thank you|order|add|want|would like|can i have|get me|i want)\b/gi;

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

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/^[/#]+/, '')
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '0';
  return amount.toFixed(2).replace(/\.00$/, '');
}

function isSizeGroup(name) {
  return /size|pizza/i.test(String(name || ''));
}

function sizeTokenOf(text) {
  const haystack = ` ${normalizeText(text)} `;
  for (const word of SIZE_WORDS) {
    if (haystack.includes(` ${word} `)) return word.replace(' size', '');
  }
  return '';
}

function quantityOf(text) {
  const value = normalizeText(text);
  const prefix = value.match(/^(\d+)\s*x?\s+/);
  if (prefix) return Math.max(1, Math.min(20, Number(prefix[1]) || 1));
  const suffix = value.match(/\sx\s*(\d+)$/);
  if (suffix) return Math.max(1, Math.min(20, Number(suffix[1]) || 1));
  return 1;
}

function stripQuantity(text) {
  return normalizeText(text).replace(/^\d+\s*x?\s+/, '').replace(/\sx\s*\d+$/, '').trim();
}

function modifierMatchesSize(modifierName, sizeToken) {
  const name = normalizeText(modifierName);
  if (!sizeToken || !name) return false;
  if (name === sizeToken || name === `${sizeToken} size`) return true;
  return name.split(' ').includes(sizeToken);
}

function lineTotal(line) {
  return Number(line.unitPrice || 0) * Number(line.quantity || 1);
}

function cartTotal(cart = []) {
  return cart.reduce((sum, line) => sum + lineTotal(line), 0);
}

function formatCart(cart = []) {
  if (!cart.length) return 'Your cart is empty. Reply with a dish name to add an item.';
  const lines = cart.map((line, index) => {
    const size = line.sizeName ? ` (${line.sizeName})` : '';
    return `${index + 1}. ${line.quantity} x ${line.name}${size} — ${formatMoney(lineTotal(line))}`;
  });
  return `Cart\n${lines.join('\n')}\nTotal — ${formatMoney(cartTotal(cart))}\nReply CONFIRM to place the order or CANCEL to clear it.`;
}

function isActiveItem(item) {
  if (!item || item.deleted_at) return false;
  return item.available !== false;
}

function categoryName(item) {
  const cats = Array.isArray(item && item.categories) ? item.categories : [];
  const first = cats.find((category) => category && category.name);
  return first ? String(first.name) : '';
}

function stripSizes(text) {
  let value = ` ${stripQuantity(text)} `;
  for (const word of SIZE_WORDS) {
    value = value.replaceAll(` ${word} `, ' ');
  }
  return value.replace(/\s+/g, ' ').trim();
}

function matchItems(text, items = []) {
  const haystack = stripSizes(text);
  if (!haystack || haystack.length < 3) return [];
  const scored = [];
  for (const item of items) {
    if (!isActiveItem(item)) continue;
    const name = normalizeText(item.name);
    if (!name) continue;
    if (haystack.includes(name) || (haystack.length >= 5 && name.includes(haystack))) {
      scored.push({ item, score: name.length });
    }
  }
  scored.sort((left, right) => right.score - left.score);
  if (!scored.length) return [];
  const best = scored[0].score;
  return scored.filter((row) => row.score === best).map((row) => row.item);
}

function sizeOptions(item) {
  const groups = Array.isArray(item && item.groups) ? item.groups : [];
  const sizeGroups = groups.filter((group) => isSizeGroup(group.name) || (group.modifiers || []).some((mod) => sizeTokenOf(mod.name)));
  const source = sizeGroups.length ? sizeGroups : groups;
  const options = [];
  for (const group of source) {
    for (const modifier of group.modifiers || []) {
      if (!modifier || !modifier.name) continue;
      options.push({ group, modifier });
    }
  }
  return options;
}

function findSize(item, sizeToken) {
  if (!sizeToken) return null;
  return sizeOptions(item).find((option) => modifierMatchesSize(option.modifier.name, sizeToken)) || null;
}

function buildLine(item, quantity, sizeMatch) {
  const sizePrice = sizeMatch ? Number(sizeMatch.modifier.price || 0) : 0;
  const unitPrice = Number(item.price || 0) + sizePrice;
  return {
    itemId: recordKey(item.id),
    name: String(item.name || '').trim(),
    category: categoryName(item),
    quantity,
    sizeName: sizeMatch ? String(sizeMatch.modifier.name) : '',
    unitPrice,
    modifier: sizeMatch
      ? {
        groupId: recordKey(sizeMatch.group.id),
        groupName: String(sizeMatch.group.name || ''),
        required: Number(sizeMatch.group.required_modifiers || 0),
        modifierId: recordKey(sizeMatch.modifier.id),
        dishId: recordKey(sizeMatch.modifier.dishId),
        name: String(sizeMatch.modifier.name),
        price: sizePrice,
      }
      : null,
  };
}

async function resolveDb(db) {
  return db || getClient();
}

async function loadConversationState(conversationId, db) {
  const raw = recordRawId(conversationId);
  if (!raw) return { cart: [], pending: null };
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT cart, pending FROM whatsapp_conversation WHERE id = type::record('whatsapp_conversation', $raw) LIMIT 1`,
    { raw },
  ));
  const row = rows[0] || {};
  return {
    cart: Array.isArray(row.cart) ? row.cart : [],
    pending: row.pending && typeof row.pending === 'object' ? row.pending : null,
  };
}

async function saveConversationState(conversationId, { cart, pending }, db) {
  const raw = recordRawId(conversationId);
  if (!raw) return;
  const client = await resolveDb(db);
  await client.query(
    `UPDATE type::record('whatsapp_conversation', $raw) MERGE $data`,
    { raw, data: { cart: cart || [], pending: pending || null } },
  );
}

async function loadOrderCatalog(db) {
  const client = await resolveDb(db);
  const items = rowsOf(await client.query(
    `SELECT id, name, price, available, deleted_at, categories FROM menu_item WHERE deleted_at = none LIMIT 500 FETCH categories`,
  ));
  const relations = rowsOf(await client.query(
    `SELECT in, out, required_modifiers FROM menu_item_modifier_group FETCH out, out.modifiers, out.modifiers.modifier`,
  ));
  const groupsByItem = new Map();
  for (const relation of relations) {
    const itemId = recordKey(relation.in);
    const group = relation.out && typeof relation.out === 'object' ? relation.out : null;
    if (!itemId || !group) continue;
    const modifiers = (Array.isArray(group.modifiers) ? group.modifiers : []).map((modifier) => ({
      id: recordKey(modifier.id),
      name: modifier.modifier && modifier.modifier.name ? modifier.modifier.name : modifier.name,
      price: Number(modifier.price || 0),
      dishId: recordKey(modifier.modifier && modifier.modifier.id ? modifier.modifier.id : modifier.modifier),
    }));
    const list = groupsByItem.get(itemId) || [];
    list.push({
      id: recordKey(relation.id),
      name: group.name,
      required_modifiers: relation.required_modifiers,
      modifiers,
    });
    groupsByItem.set(itemId, list);
  }
  return items.map((item) => ({ ...item, groups: groupsByItem.get(recordKey(item.id)) || [] }));
}

function choosePrompt(items) {
  const lines = items.map((item, index) => `${index + 1}. ${item.name}${categoryName(item) ? ` — ${categoryName(item)}` : ''}`);
  return `Which dish should I add?\n${lines.join('\n')}\nReply with the number.`;
}

function sizePrompt(item) {
  const sizes = sizeOptions(item).map((option) => option.modifier.name);
  return `${item.name} needs a size: ${sizes.join(', ')}.`;
}

async function placeWhatsappOrder({ phone, cart, customerId }, db) {
  const client = await resolveDb(db);
  const types = rowsOf(await client.query(`SELECT id, name FROM order_type`));
  const orderType = types.find((row) => /delivery/i.test(row.name))
    || types.find((row) => /take away/i.test(row.name))
    || types[0];
  if (!orderType) {
    throw new Error('No order type is configured');
  }
  const maxRows = rowsOf(await client.query(
    `SELECT math::max(invoice_number) AS invoice_number, math::max(auto_id) AS auto_id FROM order GROUP ALL`,
  ));
  const invoiceNumber = Number(maxRows[0] && maxRows[0].invoice_number || 0) + 1;
  const autoId = Number(maxRows[0] && maxRows[0].auto_id || 0) + 1;
  const now = new Date();
  const createdItems = [];
  for (const [index, line] of cart.entries()) {
    const modifiers = [];
    if (line.modifier) {
      modifiers.push({
        id: line.modifier.groupId,
        in: line.itemId,
        out: { id: line.modifier.groupId, name: line.modifier.groupName },
        required_modifiers: line.modifier.required,
        has_required_modifiers: Number(line.modifier.required || 0) > 0,
        selectedModifiers: [{
          id: `${Date.now()}${index}`,
          quantity: 1,
          dish: { id: line.modifier.dishId, name: line.modifier.name, price: line.modifier.price },
          price: line.modifier.price,
          level: 1,
          isModifier: true,
          newOrOld: 'new',
          catalogModifierId: line.modifier.modifierId,
        }],
      });
    }
    const created = rowsOf(await client.query(
      `CREATE order_item CONTENT $data`,
      {
        data: {
          item: line.itemId,
          price: line.unitPrice,
          quantity: line.quantity,
          modifiers,
          service_charges: 0,
          discount: 0,
          tax: 0,
          tax_mode: 'exclusive',
          is_suspended: false,
          is_addition: false,
          position: index,
          level: 0,
          category: line.category || undefined,
          created_at: now,
        },
      },
    ));
    if (created[0]) createdItems.push(created[0]);
  }
  const order = rowsOf(await client.query(
    `CREATE order CONTENT $data`,
    {
      data: {
        auto_id: autoId,
        invoice_number: invoiceNumber,
        invoice_display: String(invoiceNumber),
        status: 'In Progress',
        order_type: recordKey(orderType.id),
        items: createdItems.map((item) => recordKey(item.id)),
        customer: customerId || undefined,
        covers: 1,
        tags: ['WhatsApp'],
        notes: `WhatsApp order from ${normalizeWhatsappPhone(phone)}`,
        created_at: now,
        updated_at: now,
      },
    },
  ))[0];
  for (const item of createdItems) {
    await client.query(`UPDATE $id MERGE { order: $order }`, {
      id: item.id,
      order: order && order.id,
    });
  }
  return { order, invoiceNumber };
}

function commandOfOrder(body) {
  const token = normalizeText(body);
  if (token === 'cart' || token === 'confirm' || token === 'cancel' || token === 'order') return token;
  return '';
}

async function handleOrderMessage({ body, conversation, phone }, deps = {}) {
  const conversationId = conversation && conversation.id;
  const loadState = deps.loadConversationState || loadConversationState;
  const saveState = deps.saveConversationState || saveConversationState;
  const loadCatalog = deps.loadOrderCatalog || loadOrderCatalog;
  const placeOrder = deps.placeWhatsappOrder || placeWhatsappOrder;
  const state = conversationId ? await loadState(conversationId, deps.db) : { cart: [], pending: null };
  let cart = [...state.cart];
  let pending = state.pending;
  const command = commandOfOrder(body);

  const persist = async () => {
    if (conversationId) await saveState(conversationId, { cart, pending }, deps.db);
  };

  if (command === 'cart') {
    return { handled: true, kind: 'cart', text: formatCart(cart) };
  }
  if (command === 'cancel') {
    cart = [];
    pending = null;
    await persist();
    return { handled: true, kind: 'cancel', text: 'Cart cleared. Reply with a dish name to start again.' };
  }
  if (command === 'order') {
    return { handled: true, kind: 'order', text: ORDER_HINT };
  }
  if (command === 'confirm') {
    if (!cart.length) {
      return { handled: true, kind: 'confirm', text: 'Your cart is empty. Reply with a dish name to add an item.' };
    }
    const placed = await placeOrder({
      phone,
      cart,
      customerId: conversation && conversation.customer,
    }, deps.db);
    const summary = formatCart(cart);
    cart = [];
    pending = null;
    await persist();
    return {
      handled: true,
      kind: 'confirm',
      text: `Order ${placed.invoiceNumber} is in the kitchen.\n${summary.replace('\nReply CONFIRM to place the order or CANCEL to clear it.', '')}`,
    };
  }

  const catalog = await loadCatalog(deps.db);
  const items = catalog.items || catalog;

  if (pending && pending.kind === 'choose_item') {
    const index = Number(normalizeText(body)) - 1;
    const chosen = pending.options && pending.options[index];
    if (!chosen) {
      return { handled: true, kind: 'choose_item', text: choosePrompt(pending.options || []) };
    }
    const item = items.find((row) => recordKey(row.id) === chosen.itemId) || chosen;
    pending = { kind: 'choose_size', itemId: recordKey(item.id), quantity: pending.quantity || 1, sizeToken: pending.sizeToken || '' };
    if (pending.sizeToken) {
      const sizeMatch = findSize(item, pending.sizeToken);
      if (sizeMatch) {
        cart.push(buildLine(item, pending.quantity, sizeMatch));
        pending = null;
        await persist();
        return { handled: true, kind: 'added', text: `Added ${cart[cart.length - 1].quantity} x ${item.name} (${sizeMatch.modifier.name}).\n${formatCart(cart)}` };
      }
    }
    await persist();
    return { handled: true, kind: 'need_size', text: sizePrompt(item) };
  }

  if (pending && pending.kind === 'choose_size') {
    const item = items.find((row) => recordKey(row.id) === pending.itemId);
    const sizeMatch = item ? findSize(item, sizeTokenOf(body) || normalizeText(body)) : null;
    if (!item || !sizeMatch) {
      return { handled: true, kind: 'need_size', text: item ? sizePrompt(item) : 'Please reply with a dish name.' };
    }
    cart.push(buildLine(item, pending.quantity || 1, sizeMatch));
    pending = null;
    await persist();
    return { handled: true, kind: 'added', text: `Added ${cart[cart.length - 1].quantity} x ${item.name} (${sizeMatch.modifier.name}).\n${formatCart(cart)}` };
  }

  const matches = matchItems(body, items);
  if (!matches.length) return { handled: false };

  const quantity = quantityOf(body);
  const sizeToken = sizeTokenOf(body);
  let chosen = matches;
  if (sizeToken) {
    const withSize = matches.filter((item) => findSize(item, sizeToken));
    if (withSize.length) chosen = withSize;
  }
  if (chosen.length > 1) {
    pending = {
      kind: 'choose_item',
      quantity,
      sizeToken,
      options: chosen.map((item) => ({
        itemId: recordKey(item.id),
        name: item.name,
        categories: item.categories,
      })),
    };
    await persist();
    return { handled: true, kind: 'choose_item', text: choosePrompt(chosen) };
  }

  const item = chosen[0];
  const needsSize = sizeOptions(item).length > 0;
  if (needsSize && !sizeToken) {
    pending = { kind: 'choose_size', itemId: recordKey(item.id), quantity };
    await persist();
    return { handled: true, kind: 'need_size', text: sizePrompt(item) };
  }
  const sizeMatch = sizeToken ? findSize(item, sizeToken) : null;
  if (needsSize && !sizeMatch) {
    pending = { kind: 'choose_size', itemId: recordKey(item.id), quantity };
    await persist();
    return { handled: true, kind: 'need_size', text: sizePrompt(item) };
  }
  cart.push(buildLine(item, quantity, sizeMatch));
  pending = null;
  await persist();
  const added = cart[cart.length - 1];
  const sizeLabel = added.sizeName ? ` (${added.sizeName})` : '';
  return {
    handled: true,
    kind: 'added',
    text: `Added ${added.quantity} x ${added.name}${sizeLabel} — ${formatMoney(lineTotal(added))}.\n${formatCart(cart)}`,
  };
}

module.exports = {
  ORDER_HINT,
  normalizeText,
  quantityOf,
  sizeTokenOf,
  matchItems,
  findSize,
  formatCart,
  commandOfOrder,
  handleOrderMessage,
  loadOrderCatalog,
  loadConversationState,
  saveConversationState,
  placeWhatsappOrder,
};
