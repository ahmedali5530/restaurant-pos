'use strict';

/**
 * WhatsApp dish ordering after the first greeting.
 *
 * Customers can add dishes with size and modifiers, review or change the cart,
 * repeat a previous order, accept an upsell, then confirm delivery or takeaway.
 * CONFIRM writes an In Progress POS order with kitchen stage rows.
 */

const { getClient } = require('../../lib/surreal-client');
const { normalizeWhatsappPhone, recordRawId } = require('./whatsapp.inbound.store');
const { rewriteUrduMessage } = require('./whatsapp.urdu');
const { registerOrderProgressTarget } = require('./order.progress.store');
const { allocateOrderNumbers } = require('./order.numbers');
const { loadWhatsappCatalog, formatMenuLine, isSellableDish } = require('./whatsapp.catalog');
const { rewriteSpokenOrder } = require('./whatsapp.speech');
const { wantsMenu } = require('./whatsapp.urdu');
const { resolveDeliveryDrop, checkDeliveryDrop, extractUrls } = require('./whatsapp.delivery-geo');
const {
  deliveryOpen,
  channelPrompt,
  quoteCart,
  formatQuote,
  paymentPrompt,
  paymentOf,
  loadCheckoutContext,
  applyTaxModes,
  menuTaxNote,
  taxModeOf,
  taxesOf,
} = require('./whatsapp.checkout');

const ORDER_HINT = 'Reply with a dish and size, for example small Chicken Fajita. Reply CART to review, REMOVE 1 to drop a line, REPEAT for your last order, CONFIRM to place it, or CANCEL to clear it.';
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
const FILLER = /\b(please|pls|plz|thanks|thank you|order|add|want|would like|can i have|can you have|could i have|could you|get me|i want|i would like|give me)\b/gi;
const STOP = new Set(['a', 'an', 'the', 'with', 'and', 'for', 'of', 'to', 'my', 'me']);
const YES = new Set(['yes', 'y', 'yeah', 'yep', 'yup', 'ok', 'okay', 'sure', 'alright', 'allright', 'add', '1']);
const NO = new Set(['no', 'n', 'nope', 'skip', 'nah', '0']);
const HELLO = /^(hi|hello|hey|salam|aoa|assalam|good morning|good evening|good afternoon)\b/;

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

function recordRaw(value) {
  const key = recordKey(value);
  return key.includes(':') ? key.split(':').slice(1).join(':') : key;
}

function recordLink(table, value) {
  const raw = recordRaw(value);
  return raw ? { table, raw } : null;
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

function expandToken(token) {
  const pieces = [token];
  const packed = String(token || '').match(/^(\d+)(pc|pcs|piece|pieces)$/);
  if (packed) pieces.push(packed[1], 'pc');
  return pieces;
}

function tokensOf(text) {
  const tokens = [];
  for (const raw of normalizeText(text).split(' ')) {
    const token = String(raw || '').replace(/^-+|-+$/g, '');
    if (!token || STOP.has(token)) continue;
    if (token.length <= 1 && !/^\d+$/.test(token)) continue;
    for (const piece of expandToken(token === 'pieces' || token === 'piece' || token === 'pcs' ? 'pc' : token)) {
      if (!tokens.includes(piece)) tokens.push(piece);
    }
  }
  return tokens;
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

function lineExtrasTotal(line) {
  return (Array.isArray(line.modifiers) ? line.modifiers : [])
    .filter((modifier) => modifier && modifier.name !== line.sizeName)
    .reduce((sum, modifier) => sum + Number(modifier.price || 0) * Number(modifier.quantity || 1), 0);
}

function lineTotal(line) {
  return (Number(line.unitPrice || 0) + lineExtrasTotal(line)) * Number(line.quantity || 1);
}

function cartTotal(cart = []) {
  return cart.reduce((sum, line) => sum + lineTotal(line), 0);
}

function lineLabel(line) {
  const extras = (Array.isArray(line.modifiers) ? line.modifiers : [])
    .filter((modifier) => modifier && modifier.name && modifier.name !== line.sizeName)
    .map((modifier) => modifier.name);
  const bits = [line.sizeName, ...extras, line.comments].filter(Boolean);
  return bits.length ? `${line.name} (${bits.join(', ')})` : line.name;
}

function formatCart(cart = [], { commands = true, items = [], paymentTax = null, deliveryCharge = 0, paymentName = '', taxNote = '' } = {}) {
  if (!cart.length) return 'Your cart is empty. Reply with a dish name to add an item.';
  const lines = cart.map((line, index) => (
    `${index + 1}. ${line.quantity} x ${lineLabel(line)} — ${formatMoney(lineTotal(line))}`
  ));
  const quote = quoteCart(cart, items, { paymentTax, deliveryCharge });
  const summary = `Cart\n${lines.join('\n')}\n${formatQuote(quote, { paymentName })}${taxNote ? `\n${taxNote}` : ''}`;
  return commands
    ? `${summary}\nReply CONFIRM to place the order, REMOVE 1 to drop a line, or CANCEL to clear it.`
    : summary;
}

const CHANNEL_PROMPT = 'Is this Delivery or Takeaway?';
const ADDRESS_PROMPT = 'Send the delivery address, share your WhatsApp location, or paste a Google or Apple Maps link.';

function channelOf(text) {
  const token = normalizeText(text);
  if (/\bdeliver/.test(token)) return 'delivery';
  if (/\b(takeaway|take away|pickup|pick up)\b/.test(token)) return 'takeaway';
  return '';
}

function fulfillmentOf(state = {}) {
  return state.fulfillment && typeof state.fulfillment === 'object' ? { ...state.fulfillment } : {};
}

function isDropMessage(text, location) {
  if (location && Number.isFinite(Number(location.lat ?? location.latitude)) && Number.isFinite(Number(location.lng ?? location.longitude))) {
    return true;
  }
  const value = String(text || '');
  if (/\[location\]/i.test(value)) return true;
  return extractUrls(value).some((url) => /maps|goo\.gl|g\.co|apple\.com/i.test(url));
}

function looksLikeOrderIntent(body, items, command, location) {
  if (isDropMessage(body, location)) return true;
  if (['cart', 'confirm', 'repeat', 'modify', 'order'].includes(command)) return true;
  if (normalizeText(body) === 'menu') return true;
  return matchItems(body, items).length > 0 || matchCategoryItems(body, items).length > 0;
}

function canReplayDeferred(text) {
  if (!text || isDropMessage(text)) return false;
  return normalizeText(text) !== 'menu';
}

function askedForMenu(text) {
  return wantsMenu(text) || /(?:^|\n)\s*menu\s*$/i.test(String(text || ''));
}

function compactMenu(items = []) {
  const groups = new Map();
  for (const item of items) {
    if (!isActiveItem(item)) continue;
    const title = categoryName(item) || 'Menu';
    if (!groups.has(title)) groups.set(title, []);
    const line = formatMenuLine(item);
    if (line) groups.get(title).push(line.split('\n')[0]);
  }
  const sections = [...groups.entries()].map(([title, lines]) => `${title}\n${lines.join('\n')}`);
  const text = sections.length ? `Menu\n${sections.join('\n\n')}\n\n${ORDER_HINT}` : 'The menu is empty right now.';
  return text.length > 1600 ? `${text.slice(0, 1590)}…` : text;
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

function escapeRegExp(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function namedDishLines(text, items = []) {
  const haystack = normalizeText(text);
  if (!haystack) return [];
  const ranked = [...items]
    .filter(isActiveItem)
    .sort((left, right) => normalizeText(right.name).length - normalizeText(left.name).length);
  const used = [];
  const lines = [];
  for (const item of ranked) {
    const name = normalizeText(item.name);
    if (name.length < 3 || !haystack.includes(name)) continue;
    const noted = new RegExp(`\\b(?:extra|no|without|add)\\s+${escapeRegExp(name)}\\b`);
    if (noted.test(haystack) && !new RegExp(`(?:^|\\s)\\d+\\s+(?:plates?\\s+|x\\s+)?${escapeRegExp(name)}(?:\\s|$)`).test(haystack)) continue;
    if (used.some((part) => part.includes(name) || name.includes(part))) continue;
    used.push(name);
    const match = haystack.match(new RegExp(`(?:^|\\s)(\\d+)\\s+(?:plates?\\s+|x\\s+)?${escapeRegExp(name)}(?:\\s|$)`));
    const quantity = match ? Math.max(1, Math.min(20, Number(match[1]) || 1)) : 1;
    lines.push({ name: item.name, quantity });
  }
  return lines.length > 1 ? lines.map((line) => `${line.quantity} ${line.name}`) : [];
}

function matchItems(text, items = []) {
  const haystack = stripSizes(text);
  if (!haystack || haystack.length < 3) return [];
  const queryTokens = tokensOf(haystack);
  const scored = [];
  for (const item of items) {
    if (!isActiveItem(item)) continue;
    const name = normalizeText(item.name);
    if (!name) continue;
    let score = 0;
    if (haystack.includes(name)) score = 100 + name.length;
    else if (haystack.length >= 5 && name.includes(haystack)) score = 70 + haystack.length;
    else {
      const nameTokens = tokensOf(name);
      const overlap = queryTokens.filter((token) => nameTokens.includes(token));
      if (nameTokens.length && overlap.length === nameTokens.length) score = 80 + name.length;
      else if (overlap.length >= 2) score = 40 + overlap.length * 5;
      else if (overlap.length === 1 && overlap[0].length >= 5) score = 30 + overlap[0].length;
    }
    if (score > 0) scored.push({ item, score });
  }
  if (!scored.length) return [];
  scored.sort((left, right) => right.score - left.score || String(left.item.name).localeCompare(String(right.item.name)));
  const best = scored[0].score;
  const floor = best >= 70 ? best - 15 : best;
  const contained = scored.filter((row) => row.score >= 100);
  const longestContained = contained.reduce((max, row) => Math.max(max, normalizeText(row.item.name).length), 0);
  const seen = new Set();
  const matches = [];
  for (const row of scored) {
    if (row.score < floor) break;
    if (longestContained && row.score >= 100 && normalizeText(row.item.name).length < longestContained - 3) continue;
    const key = `${normalizeText(row.item.name)}|${categoryName(row.item)}`;
    if (seen.has(key) && row.score < 100) continue;
    seen.add(recordKey(row.item.id));
    matches.push(row.item);
  }
  return matches;
}

function categoryHaystack(item) {
  return (Array.isArray(item && item.categories) ? item.categories : [])
    .map((category) => normalizeText(category && category.name).replace(/[^\p{L}\p{N}\s]+/gu, ' '))
    .filter(Boolean)
    .join(' ');
}

function matchCategoryItems(text, items = []) {
  const haystack = stripSizes(text);
  if (!haystack || haystack.length < 3) return [];
  const queryTokens = tokensOf(haystack).filter((token) => token.length >= 4 && !/^\d+$/.test(token) && token !== 'pc');
  if (!queryTokens.length) return [];
  const sizeToken = sizeTokenOf(text);
  const matched = [];
  for (const item of items) {
    if (!isActiveItem(item)) continue;
    const cats = categoryHaystack(item);
    if (!cats) continue;
    const hit = queryTokens.some((token) => cats.includes(token) || cats.split(' ').some((word) => word.startsWith(token) || token.startsWith(word)));
    if (!hit) continue;
    if (sizeToken && sizeOptions(item).length && !findSize(item, sizeToken)) continue;
    matched.push(item);
  }
  return matched;
}

function pizzaLikeSizeGroup(group) {
  const name = String(group && group.name || '');
  const mods = (group && group.modifiers || []).map((modifier) => normalizeText(modifier && modifier.name));
  return /pizza|crust|special/i.test(name) || mods.includes('family') || mods.includes('party');
}

function misattachedPizzaSizeGroup(group, item) {
  const name = String(group && group.name || '');
  if (!item || itemLooksLikePizza(item) || /special|platter|deal/i.test(item.name || '')) return false;
  if (/size/i.test(name) && /pizza/i.test(name)) return true;
  return /size/i.test(name) && pizzaLikeSizeGroup(group);
}

function groupsOf(item) {
  return (Array.isArray(item && item.groups) ? item.groups : [])
    .filter((group) => !misattachedPizzaSizeGroup(group, item));
}

function itemLooksLikePizza(item) {
  return /pizza/i.test(`${item && item.name || ''} ${categoryName(item)}`);
}

function isSizeLikeGroup(group, item) {
  if (misattachedPizzaSizeGroup(group, item)) return false;
  if (isSizeGroup(group && group.name)) return true;
  return (group.modifiers || []).some((mod) => sizeTokenOf(mod.name));
}

function sizeGroups(item) {
  return groupsOf(item).filter((group) => isSizeLikeGroup(group, item));
}

function extraGroups(item) {
  return groupsOf(item).filter((group) => !isSizeLikeGroup(group, item));
}

function sizeOptions(item) {
  const options = [];
  for (const group of sizeGroups(item)) {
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

function findModifier(item, text) {
  const haystack = ` ${normalizeText(text)} `;
  let best = null;
  for (const group of groupsOf(item)) {
    for (const modifier of group.modifiers || []) {
      const name = normalizeText(modifier.name);
      if (!name) continue;
      if (haystack.includes(` ${name} `) || (name.length >= 5 && haystack.includes(name))) {
        if (!best || name.length > normalizeText(best.modifier.name).length) {
          best = { group, modifier };
        }
      }
    }
  }
  return best;
}

function nextSize(item, currentName) {
  const options = sizeOptions(item);
  const index = options.findIndex((option) => normalizeText(option.modifier.name) === normalizeText(currentName)
    || modifierMatchesSize(option.modifier.name, sizeTokenOf(currentName)));
  if (index < 0 || index >= options.length - 1) return null;
  return options[index + 1];
}

function modifierPayload(match) {
  if (!match) return null;
  return {
    groupId: recordKey(match.group.id),
    groupName: String(match.group.name || ''),
    required: Number(match.group.required_modifiers || 0),
    modifierId: recordKey(match.modifier.id),
    dishId: recordKey(match.modifier.dishId),
    name: String(match.modifier.name),
    price: Number(match.modifier.price || 0),
    quantity: 1,
  };
}

function selectedExtras(item, text, sizeName, tags = []) {
  const extras = [];
  const haystack = normalizeText(text);
  if (!haystack) return { extras, comments: '' };
  for (const group of extraGroups(item)) {
    for (const modifier of group.modifiers || []) {
      const name = normalizeText(modifier.name);
      if (name && haystack.includes(name) && modifier.name !== sizeName) {
        extras.push(modifierPayload({ group, modifier }));
      }
    }
  }
  return {
    extras,
    comments: dishCommentsOf(text, { extras, tags, dishName: item && item.name }),
  };
}

function dishCommentsOf(text, { extras = [], tags = [], dishName = '' } = {}) {
  const raw = String(text || '');
  const haystack = normalizeText(raw);
  if (!haystack) return '';
  const comments = [];
  const add = (value) => {
    const note = String(value || '').replace(/\s+/g, ' ').replace(/[.?!]+$/g, '').trim();
    if (!note) return;
    if (!comments.some((row) => normalizeText(row) === normalizeText(note))) comments.push(note);
  };

  const labeled = raw.match(/\b(?:comments?|notes?)\s*[:\-]\s*(.+)$/i);
  if (labeled) add(labeled[1]);

  for (const tag of tags) {
    const token = normalizeText(tag);
    if (token && haystack.includes(token)) add(tag);
  }

  for (const match of haystack.matchAll(/\b(?:no|without)\s+([a-z0-9]+)\b/g)) {
    if (/^(problem|thanks|thank|need|worries)$/.test(match[1])) continue;
    add(`No ${match[1]}`);
  }
  if (/\bmayo\s+(?:nahi|mat)\b/.test(haystack)) add('No mayo');
  if (/\b(?:pyaz|onions?)\s+nahi\b/.test(haystack)) add('No onion');
  if (/\b(?:tamatar|tomatoes?)\s+nahi\b/.test(haystack)) add('No tomato');

  for (const match of haystack.matchAll(/\bextra\s+([a-z0-9]+)\b/g)) {
    if (extras.some((extra) => normalizeText(extra.name).includes(match[1]))) continue;
    add(`extra ${match[1]}`);
  }
  if (/\bwell done\b/.test(haystack)) add('well done');
  if (/\bextra spicy\b/.test(haystack)) add('extra spicy');
  if (dishName && /\b(not too spicy|less spicy|medium spicy)\b/.test(haystack)) add('less spicy');
  return comments.join(', ');
}

function mergeComments(existing, extra) {
  const comments = [];
  for (const part of `${existing || ''}, ${extra || ''}`.split(',')) {
    const note = part.trim();
    if (!note) continue;
    if (!comments.some((row) => normalizeText(row) === normalizeText(note))) comments.push(note);
  }
  return comments.join(', ');
}

function commentTargetIndex(body, cart) {
  const token = normalizeText(body);
  const numbered = token.match(/\b(?:comment|note|item|line|on)\s*(\d+)\b/) || token.match(/^(\d+)\b/);
  if (numbered) {
    const index = Number(numbered[1]) - 1;
    if (index >= 0 && index < cart.length) return index;
  }
  const named = cart.findIndex((line) => token.includes(normalizeText(line.name)));
  if (named >= 0) return named;
  return cart.length ? cart.length - 1 : -1;
}

function commentOnlyMessage(body, comments, items) {
  if (!comments) return false;
  if (matchItems(body, items).length) return false;
  const leftover = normalizeText(body)
    .replace(/\b(no|without|extra|please|pls|plz|comment|comments|note|notes|on|for|the|item|line|and|with|make|add)\b/g, ' ')
    .replace(/\d+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!leftover) return true;
  return leftover.split(' ').every((word) => word.length < 3 || normalizeText(comments).includes(word));
}

async function loadDishCommentTags(db) {
  try {
    const client = await resolveDb(db);
    const rows = rowsOf(await client.query(
      `SELECT values FROM setting WHERE key = 'dish_comment_tags' AND is_global = true LIMIT 1`,
    ));
    const raw = rows[0] && rows[0].values && Array.isArray(rows[0].values.tags) ? rows[0].values.tags : [];
    return raw.map((tag) => String(tag || '').trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function taxOf(item) {
  const tax = item && item.tax && typeof item.tax === 'object' ? item.tax : null;
  const rate = Number(tax && tax.rate);
  return {
    taxId: tax ? recordKey(tax.id) : '',
    rate: Number.isFinite(rate) ? rate : 0,
  };
}

function buildLine(item, quantity, sizeMatch, extras = [], comments = '') {
  const sizePrice = sizeMatch ? Number(sizeMatch.modifier.price || 0) : 0;
  const unitPrice = Number(item.price || 0) + sizePrice;
  const tax = taxOf(item);
  const sizeMod = modifierPayload(sizeMatch);
  return {
    itemId: recordKey(item.id),
    name: String(item.name || '').trim(),
    category: categoryName(item),
    quantity,
    sizeName: sizeMatch ? String(sizeMatch.modifier.name) : '',
    unitPrice,
    taxRate: tax.rate,
    taxId: tax.taxId,
    taxMode: taxModeOf(item),
    taxes: taxesOf(item),
    comments: comments || '',
    modifier: sizeMod,
    modifiers: [sizeMod, ...extras].filter(Boolean),
  };
}

function kitchenStagesForDish(dish, kitchens = []) {
  const workflow = dish && dish.workflow && typeof dish.workflow === 'object' ? dish.workflow : null;
  const stages = workflow && Array.isArray(workflow.stages) ? workflow.stages : [];
  if (stages.length > 0) {
    const overrides = dish.stage_overrides && typeof dish.stage_overrides === 'object' ? dish.stage_overrides : {};
    return stages.map((stage, index) => {
      const stageId = recordKey(stage.id);
      const override = overrides[stageId] || overrides[recordRaw(stageId)];
      const kitchenRaw = override || stage.kitchen;
      return {
        kitchenId: recordKey(kitchenRaw && kitchenRaw.id ? kitchenRaw.id : kitchenRaw),
        sequence: Number(stage.sequence ?? index),
        isTerminal: !!stage.is_terminal || index === stages.length - 1,
        workflowId: recordKey(workflow.id),
        stageId,
        stageName: stage.name != null ? String(stage.name) : null,
        status: index === 0 ? 'pending' : 'waiting',
      };
    }).filter((stage) => stage.kitchenId);
  }
  const dishId = recordKey(dish && dish.id);
  return (kitchens || [])
    .filter((kitchen) => !kitchen.deleted_at && (kitchen.items || []).some((item) => recordKey(item) === dishId || recordRaw(item) === recordRaw(dishId)))
    .map((kitchen) => ({
      kitchenId: recordKey(kitchen.id),
      sequence: 0,
      isTerminal: true,
      workflowId: null,
      stageId: null,
      stageName: null,
      status: 'pending',
    }));
}

async function resolveDb(db) {
  return db || getClient();
}

async function loadConversationState(conversationId, db) {
  const raw = recordRawId(conversationId);
  if (!raw) return { cart: [], pending: null, last_order: null };
  const client = await resolveDb(db);
  const rows = rowsOf(await client.query(
    `SELECT cart, pending, fulfillment, last_order, customer, customer_name FROM whatsapp_conversation WHERE id = type::record('whatsapp_conversation', $raw) LIMIT 1 FETCH customer, last_order`,
    { raw },
  ));
  const row = rows[0] || {};
  return {
    cart: Array.isArray(row.cart) ? row.cart : [],
    pending: row.pending && typeof row.pending === 'object' ? row.pending : null,
    fulfillment: row.fulfillment && typeof row.fulfillment === 'object' ? row.fulfillment : {},
    last_order: row.last_order || null,
    customer: row.customer || null,
    customer_name: row.customer_name || null,
  };
}

async function saveConversationState(conversationId, { cart, pending, last_order, fulfillment }, db) {
  const raw = recordRawId(conversationId);
  if (!raw) return;
  const client = await resolveDb(db);
  const data = { cart: cart || [], pending: pending || null };
  if (fulfillment !== undefined) data.fulfillment = fulfillment || {};
  if (last_order) data.last_order = last_order;
  await client.query(
    `UPDATE type::record('whatsapp_conversation', $raw) MERGE $data`,
    { raw, data },
  );
}

async function loadOrderCatalog(db) {
  const client = await resolveDb(db);
  const loaded = await loadWhatsappCatalog(client, { withTax: true, limit: 500 });
  const items = Array.isArray(loaded.items) ? loaded.items : [];
  const stages = rowsOf(await client.query(
    `SELECT id, name, sequence, is_terminal, kitchen, workflow FROM workflow_stage`,
  ));
  const kitchens = rowsOf(await client.query(
    `SELECT id, items, deleted_at FROM kitchen WHERE deleted_at = none`,
  ));
  const stagesByWorkflow = new Map();
  for (const stage of stages) {
    const workflowId = recordKey(stage.workflow);
    if (!workflowId) continue;
    const list = stagesByWorkflow.get(workflowId) || [];
    list.push(stage);
    stagesByWorkflow.set(workflowId, list);
  }
  for (const list of stagesByWorkflow.values()) {
    list.sort((left, right) => Number(left.sequence || 0) - Number(right.sequence || 0));
  }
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
      id: recordKey(group.id) || recordKey(relation.id),
      name: group.name,
      required_modifiers: relation.required_modifiers,
      modifiers,
    });
    groupsByItem.set(itemId, list);
  }
  const catalogItems = items.map((item) => {
    const workflowId = recordKey(item.workflow);
    const workflowStages = workflowId ? (stagesByWorkflow.get(workflowId) || []) : [];
    return {
      ...item,
      groups: groupsByItem.get(recordKey(item.id)) || [],
      workflow: workflowStages.length ? { id: workflowId, stages: workflowStages } : null,
    };
  });
  return { items: catalogItems, kitchens };
}

function catalogItems(catalog) {
  const items = Array.isArray(catalog) ? catalog : (Array.isArray(catalog && catalog.items) ? catalog.items : []);
  return items.filter((item) => isSellableDish(item));
}

function catalogKitchens(catalog) {
  return Array.isArray(catalog && catalog.kitchens) ? catalog.kitchens : [];
}

function choosePrompt(items) {
  const lines = items.map((item, index) => `${index + 1}. ${item.name}${categoryName(item) ? ` — ${categoryName(item)}` : ''}`);
  return `Which dish should I add?\n${lines.join('\n')}\nReply with the number.`;
}

function sizePrompt(item) {
  const sizes = [...new Set(sizeOptions(item).map((option) => option.modifier.name))];
  return `${item.name} needs a size: ${sizes.join(', ')}.`;
}

function extraPrompt(item, group) {
  const names = (group.modifiers || []).map((modifier) => modifier.name).filter(Boolean);
  return `${item.name} needs ${group.name || 'an option'}: ${names.join(', ')}.`;
}

function nextRequiredExtra(item, line) {
  const selected = new Set((line.modifiers || []).map((modifier) => modifier.groupId));
  return extraGroups(item).find((group) => Number(group.required_modifiers || 0) > 0 && !selected.has(recordKey(group.id))) || null;
}

function isDrink(item) {
  return /drink|beverage|soda|cola|juice|coffee|tea|water|shake/i.test(`${categoryName(item)} ${item.name || ''}`);
}

function isSide(item) {
  return /side|fries|starter|wing|bread|salad|nugget/i.test(`${categoryName(item)} ${item.name || ''}`);
}

function cartHas(cart, predicate, items) {
  return cart.some((line) => {
    const item = items.find((row) => recordKey(row.id) === line.itemId);
    return item ? predicate(item) : predicate({ name: line.name, categories: [{ name: line.category }] });
  });
}

function suggestUpsell({ cart, items, profile, lastLine }) {
  const lastItem = lastLine ? items.find((row) => recordKey(row.id) === lastLine.itemId) : null;
  if (lastItem && lastLine && lastLine.sizeName) {
    const upgrade = nextSize(lastItem, lastLine.sizeName);
    if (upgrade) {
      const extra = Number(upgrade.modifier.price || 0) - Number((findSize(lastItem, sizeTokenOf(lastLine.sizeName)) || {}).modifier?.price || 0);
      return {
        kind: 'size',
        itemId: lastLine.itemId,
        sizeName: upgrade.modifier.name,
        text: `Make it ${upgrade.modifier.name}${extra > 0 ? ` for ${formatMoney(extra)} more` : ''}? Reply YES or NO.`,
      };
    }
  }
  if (lastItem) {
    const extra = extraGroups(lastItem)
      .flatMap((group) => (group.modifiers || []).map((modifier) => ({ group, modifier })))
      .find((row) => /cheese|dip|sauce|topping/i.test(row.modifier.name || '')
        && !(lastLine.modifiers || []).some((modifier) => modifier.modifierId === recordKey(row.modifier.id)));
    if (extra) {
      return {
        kind: 'modifier',
        itemId: lastLine.itemId,
        groupId: recordKey(extra.group.id),
        modifierId: recordKey(extra.modifier.id),
        text: `Add ${extra.modifier.name}${extra.modifier.price ? ` for ${formatMoney(extra.modifier.price)}` : ''}? Reply YES or NO.`,
      };
    }
  }
  if (!cartHas(cart, isDrink, items)) {
    const drink = items.find((item) => isActiveItem(item) && isDrink(item) && sizeOptions(item).length === 0);
    if (drink) {
      return {
        kind: 'item',
        itemId: recordKey(drink.id),
        text: `Add ${drink.name} for ${formatMoney(drink.price)}? Reply YES or NO.`,
      };
    }
  }
  if (!cartHas(cart, isSide, items)) {
    const side = items.find((item) => isActiveItem(item) && isSide(item) && sizeOptions(item).length === 0);
    if (side) {
      return {
        kind: 'item',
        itemId: recordKey(side.id),
        text: `Add ${side.name} for ${formatMoney(side.price)}? Reply YES or NO.`,
      };
    }
  }
  const favorite = (profile && profile.favorites || []).find((name) => (
    !cart.some((line) => normalizeText(line.name) === normalizeText(name))
  ));
  if (favorite) {
    const item = items.find((row) => isActiveItem(row) && normalizeText(row.name) === normalizeText(favorite));
    if (item) {
      return {
        kind: 'item',
        itemId: recordKey(item.id),
        text: `You often order ${item.name}. Add it this time for ${formatMoney(item.price)}? Reply YES or NO.`,
      };
    }
  }
  return null;
}

function applyUpsell(cart, offer, items) {
  if (!offer) return cart;
  if (offer.kind === 'size') {
    return cart.map((line, index) => {
      if (index !== cart.length - 1) return line;
      const item = items.find((row) => recordKey(row.id) === line.itemId);
      const sizeMatch = item ? findSize(item, sizeTokenOf(offer.sizeName) || normalizeText(offer.sizeName)) : null;
      if (!item || !sizeMatch) return line;
      const extras = (line.modifiers || []).filter((modifier) => modifier.name !== line.sizeName);
      return buildLine(item, line.quantity, sizeMatch, extras, line.comments);
    });
  }
  if (offer.kind === 'modifier') {
    return cart.map((line, index) => {
      if (index !== cart.length - 1) return line;
      const item = items.find((row) => recordKey(row.id) === line.itemId);
      if (!item) return line;
      const match = extraGroups(item)
        .flatMap((group) => (group.modifiers || []).map((modifier) => ({ group, modifier })))
        .find((row) => recordKey(row.modifier.id) === offer.modifierId);
      if (!match) return line;
      return { ...line, modifiers: [...(line.modifiers || []), modifierPayload(match)] };
    });
  }
  const item = items.find((row) => recordKey(row.id) === offer.itemId);
  if (!item) return cart;
  return [...cart, buildLine(item, 1, null, [], '')];
}

async function loadGuestProfile({ conversation, phone }, db) {
  const client = await resolveDb(db);
  const customerId = conversation && conversation.customer
    ? recordKey(conversation.customer.id || conversation.customer)
    : '';
  let customer = conversation && conversation.customer && typeof conversation.customer === 'object'
    ? conversation.customer
    : null;
  if (customerId && (!customer || !customer.name)) {
    const rows = rowsOf(await client.query(
      `SELECT id, name, phone, address, lat, lng, points FROM customer WHERE id = type::record('customer', $raw) LIMIT 1`,
      { raw: recordRaw(customerId) },
    ));
    customer = rows[0] || customer;
  }
  const name = String((customer && customer.name) || (conversation && conversation.customer_name) || '').trim();
  const address = String((customer && customer.address) || '').trim();
  const lat = Number(customer && customer.lat);
  const lng = Number(customer && customer.lng);
  const points = Number(customer && customer.points);
  let lastOrder = null;
  const lastOrderId = conversation && conversation.last_order
    ? recordKey(conversation.last_order.id || conversation.last_order)
    : '';
  if (lastOrderId) {
    const rows = rowsOf(await client.query(
      `SELECT id, invoice_number, items, created_at FROM order WHERE id = type::record('order', $raw) LIMIT 1 FETCH items, items.item`,
      { raw: recordRaw(lastOrderId) },
    ));
    lastOrder = rows[0] || null;
  }
  if (!lastOrder && customerId) {
    const rows = rowsOf(await client.query(
      `SELECT id, invoice_number, items, created_at FROM order WHERE customer = type::record('customer', $raw) AND deleted_at = none ORDER BY created_at DESC LIMIT 1 FETCH items, items.item`,
      { raw: recordRaw(customerId) },
    ));
    lastOrder = rows[0] || null;
  }
  const favorites = [];
  if (customerId) {
    const rows = rowsOf(await client.query(
      `SELECT items FROM order WHERE customer = type::record('customer', $raw) AND deleted_at = none ORDER BY created_at DESC LIMIT 8 FETCH items, items.item`,
      { raw: recordRaw(customerId) },
    ));
    const counts = new Map();
    for (const order of rows) {
      for (const line of order.items || []) {
        const dishName = line && line.item && line.item.name ? String(line.item.name) : '';
        if (!dishName) continue;
        counts.set(dishName, (counts.get(dishName) || 0) + Number(line.quantity || 1));
      }
    }
    favorites.push(...[...counts.entries()].sort((left, right) => right[1] - left[1]).map((row) => row[0]));
  }
  return {
    name,
    address,
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    points: Number.isFinite(points) ? points : 0,
    customerId: customerId || (customer && recordKey(customer.id)) || '',
    lastOrder,
    favorites,
    phone: normalizeWhatsappPhone(phone),
  };
}

function lastOrderLines(order) {
  const items = Array.isArray(order && order.items) ? order.items : [];
  return items.map((line) => {
    const dish = line && line.item && typeof line.item === 'object' ? line.item : {};
    const modifiers = Array.isArray(line.modifiers) ? line.modifiers : [];
    const selected = [];
    for (const group of modifiers) {
      for (const chosen of group.selectedModifiers || []) {
        selected.push({
          groupId: recordKey(group.id),
          groupName: group.out && group.out.name ? String(group.out.name) : String(group.name || ''),
          required: Number(group.required_modifiers || 0),
          modifierId: recordKey(chosen.catalogModifierId || chosen.id),
          dishId: recordKey(chosen.dish && chosen.dish.id ? chosen.dish.id : chosen.dish),
          name: chosen.dish && chosen.dish.name ? String(chosen.dish.name) : String(chosen.name || ''),
          price: Number(chosen.price || 0),
          quantity: Number(chosen.quantity || 1),
        });
      }
    }
    const size = selected.find((modifier) => sizeTokenOf(modifier.name) || /size/i.test(modifier.groupName));
    return {
      itemId: recordKey(dish.id || line.item),
      name: String(dish.name || line.name || 'Item'),
      category: String(line.category || ''),
      quantity: Number(line.quantity || 1),
      sizeName: size ? size.name : '',
      unitPrice: Number(line.price || dish.price || 0),
      taxRate: 0,
      taxId: '',
      comments: String(line.comments || ''),
      modifier: size || null,
      modifiers: selected,
    };
  }).filter((line) => line.itemId || line.name);
}

function formatLastOrder(order) {
  const lines = lastOrderLines(order);
  if (!lines.length) return '';
  return lines.map((line) => `${line.quantity} x ${lineLabel(line)}`).join(', ');
}

function greetingFor(profile = {}, config = {}) {
  const saved = String(config.greetingText || '').trim();
  const hello = profile.name ? `Welcome back, ${profile.name}.` : (saved || 'Thanks for messaging us.');
  const points = profile.points > 0 ? ` You have ${formatMoney(profile.points)} points.` : '';
  const last = formatLastOrder(profile.lastOrder);
  const repeat = last ? `\nLast time you ordered ${last}. Reply REPEAT to order the same again.` : '';
  return `${hello}${points}${repeat}\n\n${CHANNEL_PROMPT}\nReply MENU, HOURS, HELP, or a dish name after you choose.`;
}

async function ensureCustomer({ profile, name, address, lat, lng, phone }, db) {
  const client = await resolveDb(db);
  const coords = {};
  if (Number.isFinite(Number(lat))) coords.lat = Number(lat);
  if (Number.isFinite(Number(lng))) coords.lng = Number(lng);
  if (profile.customerId) {
    const patch = { ...coords };
    if (address && address !== profile.address) patch.address = address;
    if (Object.keys(patch).length) {
      await client.query(
        `UPDATE type::record('customer', $raw) MERGE $patch`,
        { raw: recordRaw(profile.customerId), patch },
      );
    }
    return profile.customerId;
  }
  const created = rowsOf(await client.query(
    `CREATE customer CONTENT $data`,
    {
      data: {
        name: name || 'WhatsApp customer',
        phone: normalizeWhatsappPhone(phone),
        address: address || undefined,
        ...coords,
        created_at: new Date(),
      },
    },
  ));
  return created[0] ? recordKey(created[0].id) : '';
}

async function nextInvoiceNumber(client) {
  return allocateOrderNumbers(client);
}

async function placeWhatsappOrder({ phone, cart, customerId, orderTypeName, address, lat, lng, customerName, autoAccept, conversationId, paymentType, paymentTax, deliveryCharge }, db) {
  const client = await resolveDb(db);
  const types = rowsOf(await client.query(`SELECT id, name FROM order_type`));
  const wanted = String(orderTypeName || '');
  const orderType = types.find((row) => new RegExp(wanted, 'i').test(row.name))
    || types.find((row) => /delivery/i.test(row.name))
    || types.find((row) => /take away|takeaway|pickup/i.test(row.name))
    || types[0];
  if (!orderType) {
    throw new Error('No order type is configured');
  }
  const catalog = await loadOrderCatalog(db);
  const items = catalogItems(catalog);
  const kitchens = catalogKitchens(catalog);
  const now = new Date();
  const { invoiceNumber, invoiceDisplay, autoId } = await nextInvoiceNumber(client);
  const createdItems = [];
  const createdKitchens = [];
  let taxAmount = 0;
  for (const [index, line] of cart.entries()) {
    const dish = items.find((item) => recordKey(item.id) === line.itemId) || { id: line.itemId, name: line.name };
    const modifiers = [];
    const grouped = new Map();
    for (const modifier of line.modifiers || (line.modifier ? [line.modifier] : [])) {
      if (!modifier) continue;
      const key = modifier.groupId || modifier.name;
      if (!grouped.has(key)) {
        grouped.set(key, {
          id: modifier.groupId,
          in: line.itemId,
          out: { id: modifier.groupId, name: modifier.groupName },
          required_modifiers: modifier.required,
          has_required_modifiers: Number(modifier.required || 0) > 0,
          selectedModifiers: [],
        });
      }
      grouped.get(key).selectedModifiers.push({
        id: `${Date.now()}${index}${grouped.get(key).selectedModifiers.length}`,
        quantity: modifier.quantity || 1,
        dish: { id: modifier.dishId, name: modifier.name, price: modifier.price },
        price: modifier.price,
        level: 1,
        isModifier: true,
        newOrOld: 'new',
        catalogModifierId: modifier.modifierId,
      });
    }
    modifiers.push(...grouped.values());
    const extras = lineExtrasTotal(line);
    const price = Number(line.unitPrice || 0) + extras;
    const lineQuote = quoteCart([line], [{ id: line.itemId, tax_mode: line.taxMode, taxes: line.taxes }], { paymentTax });
    const tax = lineQuote.taxAmount;
    taxAmount += tax;
    const created = rowsOf(await client.query(
      `CREATE order_item SET
        item = type::record('menu_item', $itemRaw),
        price = $price,
        quantity = $quantity,
        modifiers = $modifiers,
        comments = $comments,
        service_charges = 0,
        discount = 0,
        tax = $tax,
        taxes = IF $taxRaw != NONE { [type::record('tax', $taxRaw)] } ELSE { [] },
        tax_mode = $taxMode,
        is_suspended = false,
        is_addition = false,
        position = $position,
        level = 0,
        category = $category,
        created_at = $now`,
      {
        itemRaw: recordRaw(line.itemId),
        price,
        quantity: line.quantity,
        modifiers,
        comments: line.comments || undefined,
        tax,
        taxRaw: line.taxMode === 'inclusive' && line.taxes && line.taxes[0] && line.taxes[0].id
          ? recordRaw(line.taxes[0].id)
          : (paymentTax && paymentTax.id ? recordRaw(paymentTax.id) : (line.taxId ? recordRaw(line.taxId) : undefined)),
        taxMode: line.taxMode === 'inclusive' ? 'inclusive' : 'exclusive',
        position: index,
        category: line.category || undefined,
        now,
      },
    ));
    if (!created[0]) continue;
    createdItems.push(created[0]);
    if (!autoAccept) continue;
    for (const stage of kitchenStagesForDish(dish, kitchens)) {
      const kitchenRow = rowsOf(await client.query(
        `CREATE order_item_kitchen SET
          kitchen = type::record('kitchen', $kitchenRaw),
          order_item = $orderItem,
          status = $status,
          sequence = $sequence,
          is_terminal = $isTerminal,
          workflow = IF $workflowRaw != NONE { type::record('workflow', $workflowRaw) } ELSE { NONE },
          stage = IF $stageRaw != NONE { type::record('workflow_stage', $stageRaw) } ELSE { NONE },
          stage_name = $stageName,
          created_at = $now,
          activated_at = $activatedAt`,
        {
          kitchenRaw: recordRaw(stage.kitchenId),
          orderItem: created[0].id,
          status: stage.status,
          sequence: stage.sequence,
          isTerminal: stage.isTerminal,
          workflowRaw: stage.workflowId ? recordRaw(stage.workflowId) : undefined,
          stageRaw: stage.stageId ? recordRaw(stage.stageId) : undefined,
          stageName: stage.stageName || undefined,
          now,
          activatedAt: stage.status === 'pending' ? now : undefined,
        },
      ));
      if (kitchenRow[0]) createdKitchens.push(kitchenRow[0]);
    }
  }
  const delivery = /delivery/i.test(orderType.name)
    ? {
      address: address || '',
      name: customerName || '',
      phone: normalizeWhatsappPhone(phone),
      ...(Number.isFinite(Number(lat)) ? { lat: Number(lat) } : {}),
      ...(Number.isFinite(Number(lng)) ? { lng: Number(lng) } : {}),
    }
    : undefined;
  const order = rowsOf(await client.query(
    `CREATE order SET
      auto_id = $autoId,
      invoice_number = $invoiceNumber,
      invoice_display = $invoiceDisplay,
      status = $status,
      order_type = type::record('order_type', $orderTypeRaw),
      items = $items,
      customer = IF $customerRaw != NONE { type::record('customer', $customerRaw) } ELSE { NONE },
      covers = 1,
      tags = ['WhatsApp'],
      notes = $notes,
      tax = IF $orderTaxRaw != NONE { type::record('tax', $orderTaxRaw) } ELSE { NONE },
      tax_amount = $taxAmount,
      delivery = $delivery,
      created_at = $now,
      updated_at = $now`,
    {
      autoId,
      invoiceNumber,
      invoiceDisplay: invoiceDisplay || String(invoiceNumber),
      orderTypeRaw: recordRaw(orderType.id),
      items: createdItems.map((item) => item.id),
      customerRaw: customerId ? recordRaw(customerId) : undefined,
      taxAmount: Number(taxAmount.toFixed(2)),
      notes: paymentType && paymentType.name ? `WhatsApp order. Pay by ${paymentType.name}.` : 'WhatsApp order',
      orderTaxRaw: paymentTax && paymentTax.id ? recordRaw(paymentTax.id) : undefined,
      delivery,
      status: autoAccept ? 'In Progress' : 'Pending',
      now,
    },
  ))[0];
  for (const item of createdItems) {
    await client.query(`UPDATE $id SET order = $order`, {
      id: item.id,
      order: order && order.id,
    });
  }
  if (order && order.id && paymentTax && paymentTax.id && taxAmount > 0) {
    const taxRow = rowsOf(await client.query(
      `CREATE order_tax SET order = $order, tax = type::record('tax', $taxRaw), amount = $amount`,
      { order: order.id, taxRaw: recordRaw(paymentTax.id), amount: Number(taxAmount.toFixed(2)) },
    ))[0];
    if (taxRow && taxRow.id) {
      await client.query(`UPDATE $id SET order_taxes = [$tax]`, { id: order.id, tax: taxRow.id });
    }
  }
  if (order && order.id && Number(deliveryCharge) > 0 && /delivery/i.test(orderType.name)) {
    const extra = rowsOf(await client.query(
      `CREATE order_extras SET name = 'Delivery', value = $value, created_at = $now`,
      { value: Number(deliveryCharge), now },
    ))[0];
    if (extra && extra.id) {
      await client.query(`UPDATE $id SET extras = [$extra]`, { id: order.id, extra: extra.id });
    }
  }
  if (order && order.id) {
    try {
      await registerOrderProgressTarget({
        orderId: order.id,
        channel: 'whatsapp',
        conversationKey: conversationId ? String(conversationId) : '',
        recipient: normalizeWhatsappPhone(phone),
        alreadySent: autoAccept ? ['placed', 'accepted'] : ['placed'],
      }, client);
    } catch {
      // The ticket is already placed; the progress worker can relink later.
    }
  }
  return { order, invoiceNumber, kitchenCount: createdKitchens.length };
}

function commandOfOrder(body) {
  const token = normalizeText(body);
  if (['cart', 'confirm', 'cancel', 'clear', 'order', 'repeat', 'same', 'again', 'yes', 'no', 'skip'].includes(token)) {
    if (token === 'same' || token === 'again') return 'repeat';
    return token === 'clear' ? 'cancel' : token;
  }
  if (/^(remove|delete|drop)\b/.test(token) || /^(change|qty|quantity|make)\b/.test(token)) return 'modify';
  if (/^(delivery|takeaway|take away|pickup|pick up)$/.test(token)) return token.replace(' ', '');
  return '';
}

function parseModify(body, cart) {
  const token = normalizeText(body);
  const removeIndex = token.match(/^(?:remove|delete|drop)\s+(\d+)$/);
  if (removeIndex) return { action: 'remove', index: Number(removeIndex[1]) - 1 };
  const removeName = token.match(/^(?:remove|delete|drop)\s+(.+)$/);
  if (removeName) {
    const index = cart.findIndex((line) => normalizeText(line.name).includes(removeName[1]) || removeName[1].includes(normalizeText(line.name)));
    return { action: 'remove', index };
  }
  const change = token.match(/^(?:change|qty|quantity)\s+(\d+)(?:\s+to)?\s+(\d+)$/);
  if (change) return { action: 'qty', index: Number(change[1]) - 1, quantity: Math.max(1, Math.min(20, Number(change[2]))) };
  const size = token.match(/^(?:make|change)\s+(?:(\d+)\s+)?(.+)$/);
  if (size && sizeTokenOf(size[2])) {
    return { action: 'size', index: size[1] ? Number(size[1]) - 1 : cart.length - 1, sizeToken: sizeTokenOf(size[2]) };
  }
  return null;
}

function yesNo(body) {
  const token = normalizeText(body);
  if (YES.has(token) || token === 'all right' || token === 'of course' || token === 'go ahead') return 'yes';
  if (NO.has(token)) return 'no';
  if (/^(yes|y|yeah|yep|yup|ok|okay|sure|alright|allright|all right|of course|go ahead)\b/.test(token)) return 'yes';
  if (/^(no|n|nope|nah|skip)(?:\s+(?:thanks|thank you|please))?$/.test(token)) return 'no';
  const raw = String(body || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^(please |pls |plz )?(add|include)( it| that| this| one)?$/.test(raw)) return 'yes';
  if (/^(please |pls |plz )?(don'?t|do not)( add)?( it| that| this)?$/.test(raw)) return 'no';
  return '';
}

async function finishAdd({ item, quantity, sizeMatch, extras, comments, cart, pending, items, profile, persist, skipUpsell = false }) {
  const line = buildLine(item, quantity, sizeMatch, extras, comments);
  const required = nextRequiredExtra(item, line);
  if (required) {
    pending = {
      kind: 'choose_extra',
      itemId: recordKey(item.id),
      quantity,
      sizeToken: sizeMatch ? sizeTokenOf(sizeMatch.modifier.name) : '',
      extras,
      comments,
      groupId: recordKey(required.id),
    };
    await persist(cart, pending);
    return { handled: true, kind: 'need_extra', text: extraPrompt(item, required), cart, pending };
  }
  cart = [...cart, line];
  const offer = skipUpsell ? null : suggestUpsell({ cart, items, profile, lastLine: line });
  pending = offer ? { kind: 'upsell', offer } : null;
  await persist(cart, pending);
  const added = `Added ${line.quantity} x ${lineLabel(line)} — ${formatMoney(lineTotal(line))}.\n${formatCart(cart)}`;
  return {
    handled: true,
    kind: offer ? 'upsell' : 'added',
    text: offer ? `${added}\n\n${offer.text}` : added,
    cart,
    pending,
  };
}

async function handleOrderMessage({ body, originalBody, conversation, phone, config, location }, deps = {}) {
  const conversationId = conversation && conversation.id;
  const loadState = deps.loadConversationState || loadConversationState;
  const saveState = deps.saveConversationState || saveConversationState;
  const loadCatalog = deps.loadOrderCatalog || loadOrderCatalog;
  const placeOrder = deps.placeWhatsappOrder || placeWhatsappOrder;
  const loadProfile = deps.loadGuestProfile || loadGuestProfile;
  const state = conversationId ? await loadState(conversationId, deps.db) : { cart: [], pending: null };
  let cart = [...(state.cart || [])];
  let pending = state.pending;
  let fulfillment = fulfillmentOf(state);
  const profile = deps.profile || await loadProfile({
    conversation: { ...(conversation || {}), last_order: state.last_order, customer: state.customer || (conversation && conversation.customer), customer_name: state.customer_name || (conversation && conversation.customer_name) },
    phone,
  }, deps.db).catch(() => ({ name: conversation && conversation.customer_name, lastOrder: null, favorites: [] }));
  const catalog = await loadCatalog(deps.db);
  const loadCheckout = deps.loadCheckoutContext || (deps.loadOrderCatalog ? async () => ({
    enableDelivery: true,
    deliveryCharges: 0,
    minimumOrder: 0,
    deliveryTime: 0,
    timing: [],
    paymentTypes: [],
    taxByItem: null,
  }) : loadCheckoutContext);
  const checkout = await loadCheckout(deps.db).catch(() => ({
    enableDelivery: true,
    deliveryCharges: 0,
    minimumOrder: 0,
    deliveryTime: 0,
    timing: [],
    paymentTypes: [],
    taxByItem: null,
  }));
  const items = applyTaxModes(catalogItems(catalog), checkout.taxByItem);
  const loadCommentTags = deps.loadDishCommentTags || (deps.loadOrderCatalog ? async () => [] : loadDishCommentTags);
  const commentTags = await loadCommentTags(deps.db).catch(() => []);
  const paymentTypes = Array.isArray(checkout.paymentTypes) ? checkout.paymentTypes : [];
  const deliveryChargeFor = (type) => (type === 'delivery' ? Number(checkout.deliveryCharges || 0) : 0);
  const taxNote = menuTaxNote(items);
  const { rewriteRomanUrdu, correctDishTypos, addAllAskOf } = require('./whatsapp.interpret');
  const askedMenu = askedForMenu(originalBody) || askedForMenu(body);
  const askedAddAll = addAllAskOf(originalBody) || addAllAskOf(body);
  body = askedAddAll
    ? 'add all'
    : rewriteRomanUrdu(rewriteUrduMessage(rewriteSpokenOrder(String(body || '').replace(/^\[voice\]\s*/i, '').trim(), pending)));
  if (!askedAddAll) body = correctDishTypos(body, items);
  if (fulfillment.orderType && fulfillment.address && /^delivery\s+/i.test(body) && body.includes('\n')) {
    body = body.split('\n').slice(1).join('\n').trim() || body;
  }
  const splitNamed = !String(body || '').includes('\n') ? namedDishLines(body, items) : [];
  if (splitNamed.length > 1) body = splitNamed.join('\n');
  let command = commandOfOrder(body);
  let token = normalizeText(body);
  const geoDeps = { ...deps, db: deps.db };
  if (fulfillment.orderType === 'delivery' && !deliveryOpen(checkout).open && command !== 'cancel') {
    if (channelOf(body) === 'takeaway') {
      fulfillment = { orderType: 'takeaway' };
      pending = null;
      if (conversationId) await saveState(conversationId, { cart, pending, fulfillment }, deps.db);
      return { handled: true, kind: 'channel', text: 'Takeaway it is. Reply with a dish name to start.' };
    }
    if (command !== 'cart') {
      return { handled: true, kind: 'channel', text: deliveryOpen(checkout).reason };
    }
  }

  const persist = async (nextCart = cart, nextPending = pending, lastOrder) => {
    cart = nextCart;
    pending = nextPending;
    if (conversationId) await saveState(conversationId, { cart, pending, last_order: lastOrder, fulfillment }, deps.db);
  };

  const replayQueued = async (result, queued) => {
    if (!result || !result.handled || !Array.isArray(queued) || !queued.length) return result;
    const replies = [result.text];
    let last = result;
    for (let index = 0; index < queued.length; index += 1) {
      const added = await handleOrderMessage({
        body: queued[index],
        conversation,
        phone,
        config,
        location,
        skipGreeting: true,
      }, { ...deps, profile, skipUpsell: index < queued.length - 1 });
      if (!added || !added.handled) break;
      replies.push(added.text);
      last = added;
      const latest = conversationId ? await loadState(conversationId, deps.db) : { pending: added.pending };
      const pendingKind = latest && latest.pending && latest.pending.kind;
      if (['choose_item', 'choose_size', 'choose_extra'].includes(pendingKind)) {
        const rest = queued.slice(index + 1);
        if (rest.length && conversationId) {
          await saveState(conversationId, { ...latest, pending: { ...latest.pending, queuedLines: rest } }, deps.db);
        }
        return { ...added, pending: latest.pending, text: replies.join('\n\n') };
      }
    }
    return { ...last, text: replies.join('\n\n') };
  };

  const checkoutOpen = () => pending && String(pending.kind || '').startsWith('checkout');
  const cartReply = (nextCart = cart) => formatCart(nextCart, {
    commands: !checkoutOpen(),
    items,
    paymentTax: fulfillment.paymentTax || null,
    deliveryCharge: deliveryChargeFor(fulfillment.orderType),
    paymentName: fulfillment.paymentName || '',
    taxNote,
  });
  const deliveryBlock = () => {
    const status = deliveryOpen(checkout);
    return status.open ? '' : status.reason;
  };
  const channelText = () => channelPrompt(checkout);

  const askChannel = async (deferred = '') => {
    pending = { kind: 'choose_channel', deferred: deferred || '' };
    await persist(cart, pending);
    return { handled: true, kind: 'channel', text: channelText() };
  };

  const readyText = () => (
    fulfillment.orderType === 'delivery'
      ? `Delivery to ${fulfillment.address}. Reply with a dish name to start.`
      : 'Takeaway it is. Reply with a dish name to start.'
  );

  const acceptAddress = async (rawText, pin) => {
    const drop = await checkDeliveryDrop(await resolveDeliveryDrop({
      text: rawText,
      location: pin,
    }, geoDeps), geoDeps);
    if (!drop || drop.error === 'need_address') {
      return { handled: true, kind: 'address', text: ADDRESS_PROMPT };
    }
    if (drop.error === 'need_pin' || drop.error === 'geocode_failed') {
      const mapsLink = extractUrls(rawText).length > 0;
      pending = { kind: 'choose_address', deferred: (pending && pending.deferred) || '' };
      await persist(cart, pending);
      return {
        handled: true,
        kind: 'address',
        text: mapsLink
          ? 'I could not read a drop from that Maps link. Share your WhatsApp location pin, or paste a Maps link that opens the place.'
          : 'I could not place that address on the map. Share your WhatsApp location or paste a Google or Apple Maps link.',
      };
    }
    if (drop.areasChecked && !drop.inArea) {
      pending = { kind: 'choose_address', deferred: (pending && pending.deferred) || '' };
      await persist(cart, pending);
      return {
        handled: true,
        kind: 'address',
        text: 'That address is outside our delivery area. Reply Takeaway, or send another address, location, or Maps link.',
      };
    }
    fulfillment = {
      ...fulfillment,
      orderType: 'delivery',
      address: drop.address,
      lat: drop.lat,
      lng: drop.lng,
    };
    const deferred = pending && pending.deferred;
    pending = null;
    await persist(cart, pending);
    if (normalizeText(deferred) === 'menu') {
      return {
        handled: true,
        kind: 'menu',
        text: `${readyText()}\n\n${compactMenu(items)}`,
        deferred: '',
      };
    }
    return {
      handled: true,
      kind: 'address',
      text: readyText(),
      deferred: canReplayDeferred(deferred) ? deferred : '',
    };
  };

  const savedPin = () => (
    Number.isFinite(Number(profile.lat)) && Number.isFinite(Number(profile.lng))
      ? { lat: Number(profile.lat), lng: Number(profile.lng), address: profile.address }
      : null
  );

  if (HELLO.test(token) && !pending) {
    const rest = token.replace(HELLO, '').trim();
    if (!rest) {
      pending = { kind: 'choose_channel' };
      fulfillment = {};
      await persist(cart, pending);
      return { handled: true, kind: 'greeting', text: greetingFor(profile, config).replace(CHANNEL_PROMPT, channelText()) };
    }
  }

  if (pending && pending.kind === 'choose_channel') {
    const type = channelOf(body);
    if (!type) {
      if (normalizeText(body) === 'menu') return { handled: false };
      return { handled: true, kind: 'channel', text: channelText() };
    }
    const deferred = pending.deferred || (askedMenu ? 'MENU' : '');
    if (type === 'takeaway') {
      fulfillment = { orderType: 'takeaway' };
      pending = null;
      await persist(cart, pending);
      if (canReplayDeferred(deferred)) {
        body = deferred;
        command = commandOfOrder(body);
        token = normalizeText(body);
      } else if (normalizeText(deferred) === 'menu') {
        return { handled: true, kind: 'menu', text: `${readyText()}\n\n${compactMenu(items)}` };
      } else return { handled: true, kind: 'channel', text: readyText() };
    } else {
      const blocked = deliveryBlock();
      if (blocked) return { handled: true, kind: 'channel', text: blocked };
      fulfillment = { orderType: 'delivery' };
      pending = { kind: 'choose_address', deferred };
      await persist(cart, pending);
      if (deferred && isDropMessage(deferred)) {
        const accepted = await acceptAddress(deferred, location);
        if (accepted.deferred && fulfillment.address) {
          body = accepted.deferred;
          command = commandOfOrder(body);
          token = normalizeText(body);
        } else return accepted;
      } else if (profile.address) {
        return { handled: true, kind: 'address', text: `Deliver to ${profile.address}? Reply YES or send a new address, location, or Maps link.` };
      } else {
        return { handled: true, kind: 'address', text: ADDRESS_PROMPT };
      }
    }
  } else if (!fulfillment.orderType && !String(pending && pending.kind || '').startsWith('checkout') && command !== 'cancel') {
    const type = channelOf(body);
    if (type === 'takeaway') {
      fulfillment = { orderType: 'takeaway' };
      await persist(cart, pending);
      return { handled: true, kind: 'channel', text: readyText() };
    }
    if (type === 'delivery') {
      const blocked = deliveryBlock();
      if (blocked) return { handled: true, kind: 'channel', text: blocked };
      fulfillment = { orderType: 'delivery' };
      const rest = String(body || '').split('\n').slice(1).map((line) => line.trim()).filter(Boolean).join('\n');
      pending = { kind: 'choose_address', deferred: rest || (askedMenu ? 'MENU' : '') };
      await persist(cart, pending);
      if (isDropMessage(body, location)) {
        const accepted = await acceptAddress(body, location);
        return accepted;
      }
      const spokenAddress = String(body || '').split('\n')[0].replace(/^(delivery|deliver)\s+/i, '').trim();
      if (/^(delivery|deliver)\s+\S+/i.test(String(body || '')) && spokenAddress.length >= 6) {
        const accepted = await acceptAddress(spokenAddress, location);
        if (accepted && fulfillment.address && rest) {
          body = rest;
          command = commandOfOrder(body);
          token = normalizeText(body);
        } else {
          return accepted;
        }
      } else if (profile.address) {
        return { handled: true, kind: 'address', text: `Deliver to ${profile.address}? Reply YES or send a new address, location, or Maps link.` };
      } else {
        return { handled: true, kind: 'address', text: ADDRESS_PROMPT };
      }
    }
    if (!fulfillment.orderType && command !== 'confirm' && looksLikeOrderIntent(body, items, command, location)) {
      if (normalizeText(body) === 'menu') {
        await askChannel('MENU');
        return { handled: false };
      }
      return askChannel(body);
    }
  }

  if (pending && pending.kind === 'choose_address') {
    if (channelOf(body) === 'takeaway') {
      const deferred = pending.deferred || '';
      fulfillment = { orderType: 'takeaway' };
      pending = null;
      await persist(cart, pending);
      if (canReplayDeferred(deferred)) {
        body = deferred;
        command = commandOfOrder(body);
        token = normalizeText(body);
      } else if (normalizeText(deferred) === 'menu') {
        return { handled: true, kind: 'menu', text: `${readyText()}\n\n${compactMenu(items)}` };
      } else {
        return { handled: true, kind: 'channel', text: readyText() };
      }
    } else if (yesNo(body) === 'yes' && profile.address) {
      const accepted = await acceptAddress(profile.address, savedPin());
      if (accepted.deferred) {
        body = accepted.deferred;
        command = commandOfOrder(body);
        token = normalizeText(body);
      } else return accepted;
    } else if (yesNo(body) === 'no') {
      return { handled: true, kind: 'address', text: ADDRESS_PROMPT };
    } else {
      const accepted = await acceptAddress(body, location);
      if (accepted.deferred && fulfillment.address) {
        body = accepted.deferred;
        command = commandOfOrder(body);
        token = normalizeText(body);
      } else return accepted;
    }
  }

  const incomingComments = dishCommentsOf(body, { tags: commentTags });
  if (commentOnlyMessage(body, incomingComments, items) && cart.length && !(pending && ['choose_item', 'choose_size', 'choose_extra', 'choose_channel', 'choose_address'].includes(pending.kind))) {
    const index = commentTargetIndex(body, cart);
    if (index >= 0) {
      cart = cart.map((line, lineIndex) => (lineIndex === index ? { ...line, comments: mergeComments(line.comments, incomingComments) } : line));
      if (!(pending && (pending.kind === 'upsell' || String(pending.kind || '').startsWith('checkout')))) pending = null;
      await persist(cart, pending);
      const upsell = pending && pending.kind === 'upsell' && pending.offer && pending.offer.text
        ? `\n\n${pending.offer.text}`
        : '';
      return {
        handled: true,
        kind: 'comment',
        text: `Noted on ${cart[index].name}: ${cart[index].comments}.\n${cartReply()}${upsell}`,
      };
    }
  }
  if (commentOnlyMessage(body, incomingComments, items) && !cart.length) {
    return { handled: true, kind: 'comment', text: 'Add a dish first, then send a comment such as no mayo or extra cheese.' };
  }

  if (pending && pending.kind === 'upsell') {
    const answer = yesNo(body);
    if (answer === 'yes') {
      cart = applyUpsell(cart, pending.offer, items);
      pending = null;
      await persist(cart, pending);
      return { handled: true, kind: 'added', text: cartReply() };
    }
    if (answer === 'no' || command === 'cart' || command === 'confirm' || command === 'cancel') {
      pending = null;
      await persist(cart, pending);
      if (command === 'cart') return { handled: true, kind: 'cart', text: cartReply() };
      if (command === 'cancel') {
        await persist([], null);
        return { handled: true, kind: 'cancel', text: 'Cart cleared. Reply with a dish name to start again.' };
      }
      if (command !== 'confirm') {
        return { handled: true, kind: 'upsell_skip', text: `No problem.\n${cartReply()}` };
      }
    } else if (!matchItems(body, items).length) {
      return { handled: true, kind: 'upsell', text: pending.offer.text };
    } else {
      pending = null;
    }
  }

  if ((askedAddAll || addAllAskOf(body) || addAllAskOf(originalBody)) && !(pending && pending.kind === 'choose_item')) {
    return { handled: true, kind: 'help', text: 'Ask for a budget, category, or recommendation first, then reply add all.' };
  }

  if (command === 'cart') {
    return { handled: true, kind: 'cart', text: cartReply() };
  }
  if (command === 'cancel') {
    if (pending && String(pending.kind || '').startsWith('reserve_')) {
      await persist(cart, null);
      return { handled: true, kind: 'reserve_cancel', text: 'Reservation request cancelled. Reply RESERVE to start again.' };
    }
    await persist([], null);
    return { handled: true, kind: 'cancel', text: 'Cart cleared. Reply with a dish name to start again.' };
  }
  if (command === 'order') {
    return { handled: true, kind: 'order', text: ORDER_HINT };
  }
  if (command === 'repeat' || (pending && pending.kind === 'repeat' && yesNo(body))) {
    const lines = lastOrderLines(profile.lastOrder);
    if (!lines.length) {
      return { handled: true, kind: 'repeat', text: 'I do not have a previous order for you yet. Reply with a dish name to start.' };
    }
    if (!(pending && pending.kind === 'repeat')) {
      pending = { kind: 'repeat', lines };
      await persist(cart, pending);
      return {
        handled: true,
        kind: 'repeat',
        text: `Repeat this order?\n${lines.map((line, index) => `${index + 1}. ${line.quantity} x ${lineLabel(line)}`).join('\n')}\nReply YES to add it to the cart or NO to skip.`,
      };
    }
    if (yesNo(body) === 'no') {
      pending = null;
      await persist(cart, pending);
      return { handled: true, kind: 'repeat', text: 'Okay. Reply with a dish name when you are ready.' };
    }
    cart = [...cart, ...pending.lines];
    const offer = suggestUpsell({ cart, items, profile, lastLine: cart[cart.length - 1] });
    pending = offer ? { kind: 'upsell', offer } : null;
    await persist(cart, pending);
    return {
      handled: true,
      kind: offer ? 'upsell' : 'added',
      text: offer ? `${cartReply()}\n\n${offer.text}` : cartReply(),
    };
  }

  const modify = parseModify(body, cart);
  if (modify) {
    if (!cart.length) return { handled: true, kind: 'modify', text: 'Your cart is empty. Reply with a dish name to add an item.' };
    if (modify.index < 0 || modify.index >= cart.length) {
      return { handled: true, kind: 'modify', text: `I could not find that line.\n${cartReply()}` };
    }
    if (modify.action === 'remove') {
      const removed = cart[modify.index];
      cart = cart.filter((_, index) => index !== modify.index);
      await persist(cart, null);
      return { handled: true, kind: 'modify', text: `Removed ${removed.name}.\n${cartReply()}` };
    }
    if (modify.action === 'qty') {
      cart = cart.map((line, index) => (index === modify.index ? { ...line, quantity: modify.quantity } : line));
      await persist(cart, null);
      return { handled: true, kind: 'modify', text: cartReply() };
    }
    if (modify.action === 'size') {
      const line = cart[modify.index];
      const item = items.find((row) => recordKey(row.id) === line.itemId);
      const sizeMatch = item ? findSize(item, modify.sizeToken) : null;
      if (!item || !sizeMatch) {
        return { handled: true, kind: 'modify', text: item ? sizePrompt(item) : cartReply() };
      }
      const extras = (line.modifiers || []).filter((modifier) => modifier.name !== line.sizeName);
      cart = cart.map((row, index) => (index === modify.index ? buildLine(item, line.quantity, sizeMatch, extras, line.comments) : row));
      await persist(cart, null);
      return { handled: true, kind: 'modify', text: cartReply() };
    }
  }

  const addPendingOptions = async (selected) => {
    const replies = [];
    const fallbackSize = pending && pending.sizeToken || '';
    pending = null;
    await persist(cart, pending);
    for (let index = 0; index < selected.length; index += 1) {
      const option = selected[index];
      const item = items.find((row) => recordRaw(row.id) === recordRaw(option.itemId)) || option;
      const size = option.sizeToken || fallbackSize || '';
      let added = await handleOrderMessage({
        body: `${item.name || option.name}${size ? ` ${size}` : ''}`.trim(),
        conversation,
        phone,
        config,
        location,
        skipGreeting: true,
      }, { ...deps, profile, skipUpsell: index < selected.length - 1 });
      if (added && added.handled) replies.push(added.text);
      let latest = conversationId ? await loadState(conversationId, deps.db) : { pending: added && added.pending };
      if (latest && latest.pending && latest.pending.kind === 'choose_item') {
        const intended = recordRaw(item.id || option.itemId);
        const pick = (latest.pending.options || []).findIndex((row) => recordRaw(row.itemId) === intended);
        if (pick >= 0) {
          added = await handleOrderMessage({
            body: String(pick + 1),
            conversation,
            phone,
            config,
            location,
            skipGreeting: true,
          }, { ...deps, profile, skipUpsell: index < selected.length - 1 });
          if (added && added.handled) replies.push(added.text);
          latest = conversationId ? await loadState(conversationId, deps.db) : { pending: added && added.pending };
        }
      }
      if (latest && latest.pending && ['choose_item', 'choose_size', 'choose_extra'].includes(latest.pending.kind)) {
        const rest = selected.slice(index + 1);
        if (rest.length && conversationId) {
          await saveState(conversationId, { ...latest, pending: { ...latest.pending, queuedLines: rest.map((row) => `${row.name}${row.sizeToken ? ` ${row.sizeToken}` : ''}`) } }, deps.db);
        }
        return { ...added, text: replies.join('\n\n') };
      }
    }
    return { handled: true, kind: 'added', text: replies[replies.length - 1] || replies.join('\n\n') };
  };

  if (pending && pending.kind === 'choose_item') {
    if (askedAddAll || addAllAskOf(body) || addAllAskOf(originalBody)) {
      const selected = pending.options || [];
      if (!selected.length) {
        return { handled: true, kind: 'choose_item', text: choosePrompt(pending.options || []) };
      }
      return addPendingOptions(selected);
    }
    const picks = String(body || '').match(/\d+/g) || [];
    if (picks.length > 1) {
      const selected = picks.map((pick) => pending.options && pending.options[Number(pick) - 1]).filter(Boolean);
      if (selected.length !== picks.length) {
        return { handled: true, kind: 'choose_item', text: choosePrompt(pending.options || []) };
      }
      return addPendingOptions(selected);
    }
    const index = Number(token) - 1;
    let chosen = pending.options && pending.options[index];
    if (!chosen) {
      const optionItems = (pending.options || []).map((option) => (
        items.find((row) => recordKey(row.id) === option.itemId) || option
      ));
      const named = matchItems(body, optionItems);
      const namedOption = named.length === 1
        ? named[0]
        : (matchItems(body, pending.options || []).length === 1 ? matchItems(body, pending.options || [])[0] : null);
      if (namedOption) {
        chosen = (pending.options || []).find((option) => (
          recordKey(option.itemId) === recordKey(namedOption.id)
          || recordRaw(option.itemId) === recordRaw(namedOption.id)
          || normalizeText(option.name) === normalizeText(namedOption.name)
        )) || namedOption;
      }
    }
    if (!chosen) {
      const elsewhere = matchItems(body, items);
      const category = elsewhere.length ? elsewhere : matchCategoryItems(body, items);
      const optionIds = new Set((pending.options || []).map((option) => recordKey(option.itemId)));
      const outside = category.filter((item) => !optionIds.has(recordKey(item.id)));
      if (!outside.length) {
        return { handled: true, kind: 'choose_item', text: choosePrompt(pending.options || []) };
      }
      pending = null;
      await persist(cart, pending);
    } else {
      const item = items.find((row) => recordKey(row.id) === chosen.itemId) || chosen;
      const extras = pending.extras || [];
      const queued = pending.queuedLines || [];
      if (chosen.sizeToken || pending.sizeToken) {
        const sizeMatch = findSize(item, chosen.sizeToken || pending.sizeToken);
        if (sizeMatch) {
          return replayQueued(await finishAdd({
            item,
            quantity: pending.quantity || 1,
            sizeMatch,
            extras,
            comments: pending.comments || '',
            cart,
            pending,
            items,
            profile,
            persist: (nextCart, nextPending) => persist(nextCart, nextPending),
            skipUpsell: Boolean(deps.skipUpsell) || queued.length > 0,
          }), queued);
        }
      }
      if (sizeOptions(item).length) {
        pending = { ...pending, kind: 'choose_size', itemId: recordKey(item.id) };
        await persist(cart, pending);
        return { handled: true, kind: 'need_size', text: sizePrompt(item) };
      }
      return replayQueued(await finishAdd({
        item,
        quantity: pending.quantity || 1,
        sizeMatch: null,
        extras,
        comments: pending.comments || '',
        cart,
        pending,
        items,
        profile,
        persist: (nextCart, nextPending) => persist(nextCart, nextPending),
        skipUpsell: Boolean(deps.skipUpsell) || queued.length > 0,
      }), queued);
    }
  }

  if (pending && pending.kind === 'choose_size') {
    const item = items.find((row) => recordKey(row.id) === pending.itemId);
    const sizeMatch = item ? findSize(item, sizeTokenOf(body) || token) : null;
    if (!item || !sizeMatch) {
      return { handled: true, kind: 'need_size', text: item ? sizePrompt(item) : 'Please reply with a dish name.' };
    }
    return replayQueued(await finishAdd({
      item,
      quantity: pending.quantity || 1,
      sizeMatch,
      extras: pending.extras || [],
      comments: pending.comments || '',
      cart,
      pending,
      items,
      profile,
      persist: (nextCart, nextPending) => persist(nextCart, nextPending),
      skipUpsell: Boolean(deps.skipUpsell) || Boolean(pending.queuedLines && pending.queuedLines.length),
    }), pending.queuedLines || []);
  }

  if (pending && pending.kind === 'choose_extra') {
    const item = items.find((row) => recordKey(row.id) === pending.itemId);
    const group = item && extraGroups(item).find((row) => recordKey(row.id) === pending.groupId);
    const match = item ? findModifier(item, body) : null;
    const numbered = group && group.modifiers && group.modifiers[Number(token) - 1];
    const chosen = match && (!group || recordKey(match.group.id) === pending.groupId)
      ? match
      : (numbered ? { group, modifier: numbered } : null);
    if (!item || !chosen) {
      return { handled: true, kind: 'need_extra', text: item && group ? extraPrompt(item, group) : 'Please reply with a dish name.' };
    }
    const extras = [...(pending.extras || []), modifierPayload(chosen)];
    const sizeMatch = pending.sizeToken && item ? findSize(item, pending.sizeToken) : null;
    return finishAdd({
      item,
      quantity: pending.quantity || 1,
      sizeMatch,
      extras,
      comments: pending.comments || '',
      cart,
      pending,
      items,
      profile,
      persist: (nextCart, nextPending) => persist(nextCart, nextPending),
      skipUpsell: Boolean(deps.skipUpsell),
    });
  }

  const startCheckout = async () => {
    if (!cart.length) {
      return { handled: true, kind: 'confirm', text: 'Your cart is empty. Reply with a dish name to add an item.' };
    }
    if (fulfillment.orderType === 'delivery') {
      const blocked = deliveryBlock();
      if (blocked) return { handled: true, kind: 'checkout', text: blocked };
      if (checkout.minimumOrder > 0 && cartTotal(cart) < checkout.minimumOrder) {
        return {
          handled: true,
          kind: 'checkout',
          text: `The minimum delivery order is ${formatMoney(checkout.minimumOrder)}. Add more items, or reply Takeaway.\n${cartReply()}`,
        };
      }
    }
    if (!fulfillment.orderType) {
      pending = {
        kind: 'checkout_type',
        name: profile.name || '',
        autoAccept: Boolean(profile.lastOrder),
      };
      await persist(cart, pending);
      const who = profile.name ? `${profile.name}, ` : '';
      return {
        handled: true,
        kind: 'checkout',
        text: `${who}${channelText()}\n${cartReply()}`,
      };
    }
    pending = {
      kind: fulfillment.orderType === 'delivery' && !fulfillment.address ? 'checkout_address' : (profile.name ? 'checkout_payment' : 'checkout_name'),
      name: profile.name || '',
      address: fulfillment.address || profile.address || '',
      lat: fulfillment.lat,
      lng: fulfillment.lng,
      orderType: fulfillment.orderType,
      autoAccept: Boolean(profile.lastOrder),
    };
    await persist(cart, pending);
    if (pending.kind === 'checkout_address') {
      return { handled: true, kind: 'checkout', text: `${ADDRESS_PROMPT}\n${cartReply()}` };
    }
    if (pending.kind === 'checkout_name') {
      return { handled: true, kind: 'checkout', text: `What name should we put on the order?\n${cartReply()}` };
    }
    return null;
  };

  if (command === 'confirm' && !(pending && String(pending.kind || '').startsWith('checkout'))) {
    const started = await startCheckout();
    if (started) return started;
  }

  if (pending && pending.kind === 'checkout_type') {
    const type = channelOf(body);
    if (!type) {
      return { handled: true, kind: 'checkout', text: `Please reply Delivery or Takeaway.\n${formatCart(cart, { commands: false })}` };
    }
    if (type === 'delivery') {
      const blocked = deliveryBlock();
      if (blocked) return { handled: true, kind: 'checkout', text: blocked };
    }
    fulfillment = { ...fulfillment, orderType: type };
    pending = { ...pending, kind: type === 'delivery' ? 'checkout_address' : (pending.name ? 'checkout_payment' : 'checkout_name'), orderType: type };
    if (type === 'delivery') {
      await persist(cart, pending);
      if (fulfillment.address || pending.address) {
        return { handled: true, kind: 'checkout', text: `Deliver to ${fulfillment.address || pending.address}? Reply YES or send a new address, location, or Maps link.` };
      }
      return { handled: true, kind: 'checkout', text: ADDRESS_PROMPT };
    }
    if (pending.kind === 'checkout_name') {
      await persist(cart, pending);
      return { handled: true, kind: 'checkout', text: 'What name should we put on the order?' };
    }
  }

  if (pending && pending.kind === 'checkout_address') {
    if (yesNo(body) === 'yes' && (pending.address || fulfillment.address || profile.address)) {
      const accepted = await acceptAddress(pending.address || fulfillment.address || profile.address, savedPin());
      if (!fulfillment.address) return accepted;
      pending = { ...pending, address: fulfillment.address, lat: fulfillment.lat, lng: fulfillment.lng };
    } else if (yesNo(body) === 'no') {
      return { handled: true, kind: 'checkout', text: ADDRESS_PROMPT };
    } else {
      const accepted = await acceptAddress(body, location);
      if (!fulfillment.address) return accepted;
      pending = { ...pending, address: fulfillment.address, lat: fulfillment.lat, lng: fulfillment.lng };
    }
    pending = { ...pending, kind: pending.name ? 'checkout_payment' : 'checkout_name' };
    if (pending.kind === 'checkout_name') {
      await persist(cart, pending);
      return { handled: true, kind: 'checkout', text: `What name should we put on the order?\n${formatCart(cart, { commands: false })}` };
    }
  }

  if (pending && pending.kind === 'checkout_name') {
    const name = String(body || '').trim();
    if (name.length < 2) {
      return { handled: true, kind: 'checkout', text: 'Please send the name for the order.' };
    }
    pending = { ...pending, name, kind: 'checkout_payment' };
  }

  if (pending && pending.kind === 'checkout_payment') {
    if (!paymentTypes.length) {
      pending = { ...pending, kind: 'checkout_ready' };
    } else {
      const chosenPay = paymentOf(body, paymentTypes);
      if (!chosenPay) {
        await persist(cart, pending);
        return { handled: true, kind: 'checkout', text: `${paymentPrompt(paymentTypes)}\n${cartReply()}` };
      }
      fulfillment = { ...fulfillment, paymentName: chosenPay.name, paymentTax: chosenPay.tax, paymentTypeId: chosenPay.id };
      pending = { ...pending, kind: 'checkout_ready', paymentType: chosenPay };
    }
  }

  if (pending && pending.kind === 'checkout_ready') {
    let customerId = '';
    let placed = null;
    try {
      customerId = await (deps.ensureCustomer || ensureCustomer)({
        profile,
        name: pending.name,
        address: pending.address || fulfillment.address,
        lat: pending.lat || fulfillment.lat,
        lng: pending.lng || fulfillment.lng,
        phone,
      }, deps.db);
      placed = await placeOrder({
        phone,
        cart,
        customerId,
        orderTypeName: (pending.orderType || fulfillment.orderType) === 'delivery' ? 'delivery' : 'take away|takeaway|pickup',
        address: pending.address || fulfillment.address,
        lat: pending.lat || fulfillment.lat,
        lng: pending.lng || fulfillment.lng,
        customerName: pending.name,
        autoAccept: Boolean(pending.autoAccept || profile.lastOrder),
        conversationId,
        paymentType: pending.paymentType || (fulfillment.paymentName ? { name: fulfillment.paymentName } : null),
        paymentTax: (pending.paymentType && pending.paymentType.tax) || fulfillment.paymentTax || null,
        deliveryCharge: deliveryChargeFor(pending.orderType || fulfillment.orderType),
      }, deps.db);
    } catch {
      await persist(cart, pending);
      return {
        handled: true,
        kind: 'confirm',
        text: `I could not place that order just now. Please try again.\n${formatCart(cart, { commands: false })}`,
      };
    }
    const summary = cartReply();
    const checkoutName = pending.name;
    const accepted = Boolean(pending.autoAccept || profile.lastOrder);
    fulfillment = {};
    await persist([], null, placed.order && placed.order.id);
    if (conversationId && customerId && !deps.ensureCustomer) {
      try {
        const client = await resolveDb(deps.db);
        await client.query(
          `UPDATE type::record('whatsapp_conversation', $raw) MERGE { customer: type::record('customer', $customer), customer_name: $name }`,
          { raw: recordRawId(conversationId), customer: recordRaw(customerId), name: checkoutName },
        );
      } catch {
        // The order is already placed; linking the chat can be retried by staff.
      }
    }
    const thanks = checkoutName ? `Thanks, ${checkoutName}. ` : '';
    return {
      handled: true,
      kind: 'confirm',
      text: accepted
        ? `${thanks}Order ${placed.invoiceNumber} is in the kitchen.\n${summary}\nWe will message you when it is ready. Reply REPEAT next time to order the same again.`
        : `${thanks}Order ${placed.invoiceNumber} is waiting for the restaurant to accept it.\n${summary}\nWe will message you when it is accepted. Reply REPEAT next time to order the same again.`,
    };
  }

  if (isDropMessage(body, location)) {
    if (fulfillment.orderType === 'delivery') {
      pending = { kind: 'choose_address', deferred: pending && pending.deferred };
      await persist(cart, pending);
      return acceptAddress(body, location);
    }
    return { handled: true, kind: 'channel', text: fulfillment.orderType ? readyText() : CHANNEL_PROMPT };
  }

  const orderLines = String(body || '').split('\n').map((line) => line.trim()).filter(Boolean);
  if (orderLines.length > 1 && fulfillment.orderType) {
    const replies = [];
    for (let index = 0; index < orderLines.length; index += 1) {
      const added = await handleOrderMessage({
        body: orderLines[index],
        conversation,
        phone,
        config,
        location,
        skipGreeting: true,
      }, { ...deps, profile, skipUpsell: index < orderLines.length - 1 });
      if (!added || !added.handled) {
        return replies.length
          ? { handled: true, kind: 'added', text: replies.join('\n\n') }
          : { handled: false };
      }
      replies.push(added.text);
      const latest = conversationId ? await loadState(conversationId, deps.db) : { pending: added.pending };
      const pendingKind = latest && latest.pending && latest.pending.kind;
      if (['choose_item', 'choose_size', 'choose_extra'].includes(pendingKind)) {
        const queued = orderLines.slice(index + 1);
        if (queued.length && conversationId) {
          await saveState(conversationId, { ...latest, pending: { ...latest.pending, queuedLines: queued } }, deps.db);
        }
        return { ...added, pending: latest.pending, text: replies.join('\n\n') };
      }
    }
    return { handled: true, kind: 'added', text: replies[replies.length - 1] || replies.join('\n\n') };
  }

  const pizzaAsk = /\bpizza\b/i.test(body) && !/\b(tikka|fajita|pepperoni|margherita|supreme|sicilian|stuffer)\b/i.test(body);
  const pizzas = pizzaAsk
    ? items.filter((item) => /pizza/i.test(`${item.name} ${categoryName(item)}`))
    : [];
  const matches = pizzaAsk && pizzas.length ? pizzas : matchItems(body, items);
  const chosenMatches = matches.length ? matches : matchCategoryItems(body, items);
  if (!chosenMatches.length) return { handled: false };

  const quantity = quantityOf(body);
  const sizeToken = sizeTokenOf(body);
  let chosen = chosenMatches;
  if (sizeToken) {
    const withSize = chosenMatches.filter((item) => findSize(item, sizeToken));
    if (withSize.length) chosen = withSize;
  }
  const extrasGuess = chosen.length === 1 ? selectedExtras(chosen[0], body, '', commentTags) : {
    extras: [],
    comments: dishCommentsOf(body, { tags: commentTags }),
  };
  if (chosen.length === 1 && !(extrasGuess.extras || []).length && !extrasGuess.comments) {
    const leftover = stripSizes(body).replace(normalizeText(chosen[0].name), ' ').replace(/\s+/g, ' ').trim();
    if (leftover.length >= 3) extrasGuess.comments = leftover;
  }
  if (chosen.length > 1) {
    pending = {
      kind: 'choose_item',
      quantity,
      sizeToken,
      extras: extrasGuess.extras || [],
      comments: extrasGuess.comments || '',
      options: chosen.map((item) => ({
        itemId: recordKey(item.id),
        name: item.name,
        categories: item.categories,
      })),
    };
    await persist(cart, pending);
    return { handled: true, kind: 'choose_item', text: choosePrompt(chosen) };
  }

  const item = chosen[0];
  const parsed = selectedExtras(item, body, '', commentTags);
  const needsSize = sizeOptions(item).length > 0;
  if (needsSize && !sizeToken) {
    pending = { kind: 'choose_size', itemId: recordKey(item.id), quantity, extras: parsed.extras, comments: parsed.comments };
    await persist(cart, pending);
    return { handled: true, kind: 'need_size', text: sizePrompt(item) };
  }
  const sizeMatch = sizeToken ? findSize(item, sizeToken) : null;
  if (needsSize && !sizeMatch) {
    pending = { kind: 'choose_size', itemId: recordKey(item.id), quantity, extras: parsed.extras, comments: parsed.comments };
    await persist(cart, pending);
    return { handled: true, kind: 'need_size', text: sizePrompt(item) };
  }
  return finishAdd({
    item,
    quantity,
    sizeMatch,
    extras: parsed.extras,
    comments: parsed.comments,
    cart,
    pending,
    items,
    profile,
    persist: (nextCart, nextPending) => persist(nextCart, nextPending),
    skipUpsell: Boolean(deps.skipUpsell),
  });
}

module.exports = {
  ORDER_HINT,
  normalizeText,
  tokensOf,
  quantityOf,
  sizeTokenOf,
  matchItems,
  matchCategoryItems,
  dishCommentsOf,
  findSize,
  formatCart,
  commandOfOrder,
  handleOrderMessage,
  loadOrderCatalog,
  loadConversationState,
  saveConversationState,
  placeWhatsappOrder,
  kitchenStagesForDish,
  greetingFor,
  loadGuestProfile,
  suggestUpsell,
};
