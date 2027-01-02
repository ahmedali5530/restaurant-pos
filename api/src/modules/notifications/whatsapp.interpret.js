'use strict';

/**
 * Interpret conversational WhatsApp orders.
 *
 * Rules run first: greetings, delivery asks, Roman Urdu quantities, multi-item
 * lines, corrections, and dietary filters. Kashif is used only when those
 * rules cannot map the message onto the live menu.
 */

const logger = require('../../lib/logger');
const { chatCompletion } = require('../ai/ai.provider');
const { assertAllowed, recordUse, getLimits } = require('../ai/ai.quota');
const { rewriteSpokenOrder, stripVoicePrefix } = require('./whatsapp.speech');

function orderApi() {
  return require('./whatsapp.inbound.order');
}
const { rewriteUrduMessage, rewriteUrduOrder, hasUrduScript } = require('./whatsapp.urdu');
const { formatMenuLine } = require('./whatsapp.catalog');

const INTERPRET_TIMEOUT_MS = 10_000;

const ROMAN_QTY = {
  aik: '1',
  ek: '1',
  ik: '1',
  do: '2',
  teen: '3',
  char: '4',
  chaar: '4',
  panch: '5',
  paanch: '5',
};

const ROMAN_FILLER = /\b(yaar|bhai|bhej do|bhejo|bhej dein|de do|dedo|chahiye|chahye|saath mein|sath mein|please|pls|bhi|mujhe|mere liye|kar dein|kar do|kar dena|karna hai|hona chahiye|ke saath|acha suno|suno)\b/gi;
const PLURAL_DISH = /\b(burgers|pizzas|drinks)\b/gi;
const SIZE_OR_FILLER = new Set(['small', 'medium', 'large', 'regular', 'family', 'party', 'please', 'order']);

function catalogItemsOf(items) {
  return (Array.isArray(items) ? items : []).filter((item) => item && item.name && item.available !== false && !item.deleted_at);
}

function dishText(item) {
  return `${item && item.name || ''} ${item && item.description || ''} ${(item && item.categories || []).map((category) => category && category.name || category).join(' ')}`.toLowerCase();
}

function allergensOf(item) {
  return (Array.isArray(item && item.allergens) ? item.allergens : [])
    .map((value) => String(value || '').trim().toLowerCase())
    .filter(Boolean);
}

function hasAllergenTags(item) {
  if (!item) return false;
  if (typeof item.allergensTagged === 'boolean') return item.allergensTagged;
  return Array.isArray(item.allergens);
}

function looksLikeSpecificOrder(body) {
  const text = String(body || '').toLowerCase();
  return /\b(burger|pizza|pasta|fries|salad|drink|wings|roll|tikka|sauce|deal)\b/.test(text)
    && !/\b(recommend|suggest|allergic|vegetarian|what can i order)\b/.test(text);
}

function dietaryFiltersOf(body) {
  const text = String(body || '').toLowerCase();
  const asking = /\b(recommend|suggest|something|kya milega|order something|allergic|vegetarian|what can i order|recommend kar)\b/.test(text)
    || (/\bkuch\b/.test(text) && /\b(spicy|recommend|suggest|khana|achi)\b/.test(text));
  if (looksLikeSpecificOrder(text) && !asking) return null;
  const filters = {
    recommend: asking || /\b(gluten|dairy|savory|savoury)\b/.test(text),
    excludeAllergens: [],
    spice: '',
    savory: /\b(savory|savoury)\b/.test(text),
    vegetarian: /\b(vegetarian|veggie|veg)\b/.test(text),
  };
  if (/\b(gluten[\s-]?free|no gluten|without gluten|non[\s-]?gluten)\b/.test(text)) filters.excludeAllergens.push('gluten');
  if (/\b(dairy[\s-]?free|no dairy|without dairy|lactose)\b/.test(text)) filters.excludeAllergens.push('dairy');
  if (/\b(peanut|peanuts)\b/.test(text) && /\b(allerg(?:y|ic)?|without|free)\b/.test(text)) {
    filters.excludeAllergens.push('peanut');
  }
  if (/\b(less spicy|mild|not spicy|kam spicy|medium spicy|spicy nahi|zyada spicy nahi)\b/.test(text)) filters.spice = 'mild';
  else if (/\bspicy\b/.test(text)) filters.spice = 'spicy';
  if (!filters.excludeAllergens.length && !filters.spice && !filters.savory && !filters.vegetarian && !asking) {
    return null;
  }
  if (!filters.recommend && !filters.excludeAllergens.length && !filters.spice && !filters.savory && !filters.vegetarian) return null;
  return filters;
}

function stripGreeting(body) {
  return String(body || '')
    .replace(/^(hi|hello|hey|salam|aoa|assalamu? ?alaikum|good morning|good evening|good afternoon)[,!.\s]+/i, '')
    .trim();
}

function etaAskOf(body) {
  return /\b(kitni dair|kitni der|how long|eta|kab tak|kab milega)\b/i.test(String(body || ''))
    || /کتنی دیر|کب تک/.test(String(body || ''));
}

function cancelAskOf(body) {
  const text = String(body || '').toLowerCase();
  if (/\b(coke|pepsi|sprite|burger|pizza|fries|drink|salad)\b/.test(text) && /\bcancel\b/.test(text) && !/\b(order|cart)\b/.test(text)) {
    return false;
  }
  return (/\b(cancel|clear)\b/.test(text) && /\b(order|cart)\b/.test(text))
    || (/^cancel\b/.test(text.trim()) && !/\b(coke|pepsi|sprite)\b/.test(text));
}

function addressFromMessage(body) {
  const text = String(body || '');
  const labeled = text.match(/\b(?:delivery address|address|pata)\s*(?:hai|is|:)?\s*(.+)$/i);
  let address = labeled ? labeled[1] : '';
  if (!address) {
    const placed = text.match(/\b(?:house|flat|makan)\s+[\s\S]{6,160}/i);
    address = placed ? placed[0] : '';
  }
  address = String(address || '')
    .split(/\.\s+(?:please|the house|ghar|rider|payment|agar|building|usko)\b/i)[0]
    .replace(/[?.!]+$/g, '')
    .trim();
  if (address.length < 8) return '';
  return address;
}

function deliveryAskOf(body) {
  const text = stripGreeting(stripVoicePrefix(body));
  if (etaAskOf(text)) return null;
  if (!/\b(deliver|delivery|drop)\b/i.test(text) && !/ڈیلیوری|ڈلیوری|ghar pe/.test(text)) return null;
  const labeled = addressFromMessage(text);
  const addressMatch = text.match(/\b(?:deliver(?:y)?|drop)(?:\s+\w+){0,4}?\s+(?:at|to|in|for)\s+(.+)$/i)
    || text.match(/\b(?:at|to)\s+(.+)$/i);
  let address = labeled || (addressMatch ? String(addressMatch[1] || '').replace(/[?.!]+$/g, '').trim() : '');
  if (/^(me|us|you|there|here|order|a delivery order|delivery order)$/i.test(address)) address = '';
  if (/^(place|start)\b/i.test(address)) address = '';
  return { channel: 'delivery', address };
}

function rewriteRomanUrdu(body) {
  let text = String(body || '').replace(/^[-*]\s*/, '').trim();
  if (!text) return '';
  text = text.replace(ROMAN_FILLER, ' ');
  text = text.replace(/\b(aik|ek|ik|do|teen|char|chaar|panch|paanch)\b/gi, (word, _all, offset, source) => {
    const next = String(source || '').slice(offset + word.length).trim().split(/\s+/)[0] || '';
    if (/^(you|we|they|i|not|it|this|that)\b/i.test(next)) return word;
    if (/^do$/i.test(word) && /^(you|we)\b/i.test(String(source || '').slice(0, offset).trim().split(/\s+/).pop() || '')) return word;
    return ROMAN_QTY[word.toLowerCase()] || word;
  });
  text = text.replace(/\baur\b/gi, ' and ');
  text = text.replace(/\bsaath\b/gi, ' and ');
  text = text.replace(/\blarge fries\b/gi, 'Fries Large');
  text = text.replace(/\bregular fries\b/gi, 'Fries Regular');
  text = text.replace(/\b1[\s.]*5\s*(?:l|ltr|liter|litre)\b/gi, '1.5 litre');
  text = text.replace(PLURAL_DISH, (word) => word.toLowerCase().replace(/s$/, ''));
  return text.replace(/\s+,/g, ',').replace(/\s+([.!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

function correctionQtyOf(body) {
  const text = String(body || '').toLowerCase();
  if (!/\b(actually|instead|i meant|make it|make that|sorry)\b/.test(text)) return 0;
  const match = text.match(/\b(?:make it|make that|actually)\s+(two|2|three|3|four|4|one|1)\b/)
    || text.match(/\b(two|2|three|3)\b/);
  if (!match) return 0;
  const raw = match[1];
  if (raw === 'two' || raw === '2') return 2;
  if (raw === 'three' || raw === '3') return 3;
  if (raw === 'four' || raw === '4') return 4;
  if (raw === 'one' || raw === '1') return 1;
  return 0;
}

function notesOf(body) {
  const text = String(body || '').toLowerCase();
  const notes = [];
  if (/\b(no mayo|without mayo|mayo nahi|mayo mat)\b/.test(text)) notes.push('no mayo');
  if (/\b(no onions?|without onions?|onions? nahi)\b/.test(text)) notes.push('no onions');
  if (/\b(no tomatoes?|without tomatoes?|tomatoes? nahi)\b/.test(text)) notes.push('no tomatoes');
  if (/\b(extra cheese|cheese extra)\b/.test(text)) notes.push('extra cheese');
  if (/\bextra spicy\b/.test(text)) notes.push('extra spicy');
  if (/\b(medium spicy|not too hot|spicy nahi|zyada spicy nahi)\b/.test(text)) notes.push('medium spicy');
  if (/\bwell done\b/.test(text)) notes.push('well done');
  return notes;
}

function splitOrderChunks(body) {
  const text = String(body || '').trim();
  if (!text) return [];
  return text
    .replace(/\balso add\b/gi, ' and ')
    .replace(/\bsaath mein\b/gi, ' and ')
    .split(/\n+|;\s*|[.?!]\s+|\s*,\s*|\s+\bor\b\s+|\s+\band\b\s+|\s+\baur\b\s+|\s+\bwith\b\s+(?=(?:a |an |one |1 )?(?:fries|drink|salad|wings|roll)\b)/i)
    .map((part) => part.replace(/\s*[—,-]?\s*(actually|instead|i meant).*$/i, '').trim())
    .filter((part) => part && !/^(and|aur|or|with)$/i.test(part));
}

function quantityFromChunk(chunk) {
  const spoken = rewriteSpokenOrder(chunk);
  const match = spoken.match(/^(\d+)\s+/);
  if (match) return Math.max(1, Math.min(20, Number(match[1]) || 1));
  return 1;
}

function unknownDishWord(chunk, matches) {
  const { normalizeText, tokensOf } = orderApi();
  const vocab = new Set(matches.flatMap((item) => tokensOf(item.name)));
  return tokensOf(normalizeText(chunk)).some((token) => {
    if (token.length < 4 || SIZE_OR_FILLER.has(token) || /^\d+$/.test(token)) return false;
    if (vocab.has(token)) return false;
    return ![...vocab].some((name) => name.includes(token) || token.includes(name));
  });
}

function drinkAlias(chunk, items) {
  const text = String(chunk || '').toLowerCase();
  if (!/\b(drink|cola|cold drink|soft drink|1\.5 litre|345\s*ml)\b/.test(text)) return null;
  if (/\bcold drink\b/.test(text) && !/1\.5|345/.test(text)) return null;
  if (/1\.5/.test(text)) {
    return items.find((item) => /1\.5\s*l/i.test(item.name)) || null;
  }
  if (/345/.test(text)) {
    return items.find((item) => /345\s*ml/i.test(item.name)) || null;
  }
  return null;
}

const MENU_FAMILY = /\b(soups?|burgers?|pizzas?|drinks?|pastas?|desserts?|salads?|fries|deals?|rolls?|wings?|sandwiches?|sandwich)\b/i;

function familyQueryOf(body) {
  const match = String(body || '').match(MENU_FAMILY);
  if (!match) return '';
  const word = match[1].toLowerCase();
  return word === 'fries' ? 'fries' : word.replace(/s$/, '');
}

function availabilityAskOf(body) {
  const text = String(body || '').trim();
  if (!text) return null;
  const family = familyQueryOf(text);
  const bare = /^(?:or\s+)?(?:soups?|burgers?|pizzas?|drinks?|pastas?|desserts?|salads?|fries|deals?|rolls?|wings?|sandwiches?)\??$/i.test(text);
  const asking = bare
    || /\b(do\w{0,3}\s*you have|have you got|is there|are there|available|kya (?:aap ke? paas|hai)|hai kya|mil(?:ega|ti|ta)|kn kn s[ei]|kon kon s[ei]|kya kya|aap ke? paas)\b/i.test(text)
    || (/^(?:or\s+)?[a-z][a-z\s-]{2,40}\?$/i.test(text) && Boolean(family))
    || /کیا .*ہے|ہے کیا/.test(text);
  if (!asking) return null;
  const query = family || text
    .replace(/\b(do+\s*you have|do+you have|doyou have|have you got|is there|are there|any|available|please|kya|aap ke? paas|hai|kn kn s[ei]|kon kon s[ei]|kya kya|or|hain|hai)\b/gi, ' ')
    .replace(/[?.!]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (query.length < 3) return null;
  return { query };
}

function availabilityMatches(query, items) {
  const needle = String(query || '').toLowerCase().replace(/s$/, '');
  if (needle.length < 3) return [];
  return catalogItemsOf(items).filter((item) => {
    const text = dishText(item);
    return text.includes(needle) || text.includes(String(query || '').toLowerCase());
  });
}

function formatAvailabilityReply(query, items) {
  const matches = availabilityMatches(query, items).slice(0, 8);
  if (!matches.length) {
    return `We do not have ${query} on the menu. Reply MENU to see the catalog.`;
  }
  return `Yes, these are on the menu:\n${matches.map((item, index) => `${index + 1}. ${formatMenuLine(item).replace('\n  ', ' — ')}`).join('\n')}\n\nReply with a dish name to order.`;
}

function pizzaAlias(chunk, items) {
  if (!/\bpizza\b/i.test(chunk)) return null;
  const pizzas = items.filter((item) => {
    const category = (item.categories || []).map((row) => row && row.name || row).join(' ');
    const stuffed = (item.groups || []).some((group) => (group.modifiers || []).some((modifier) => /stuffed|x-large/i.test(modifier.name || '')));
    return /pizza/i.test(`${item.name} ${category}`) || stuffed;
  });
  const chunkText = orderApi().normalizeText(chunk);
  const named = pizzas.filter((item) => {
    const name = orderApi().normalizeText(item.name);
    if (chunkText.includes(name)) return true;
    const tokens = orderApi().tokensOf(item.name).filter((token) => token.length >= 5 && token !== 'chicken');
    return tokens.length > 0 && tokens.every((token) => chunkText.includes(token));
  });
  if (named.length === 1) return { item: named[0], matches: named };
  if (pizzas.length === 1) return { item: pizzas[0], matches: pizzas };
  if (pizzas.length > 1) return { item: null, matches: pizzas };
  return null;
}

function matchChunk(chunk, items) {
  const { matchItems, normalizeText, sizeTokenOf } = orderApi();
  const drink = drinkAlias(chunk, items);
  if (drink) return { item: drink, matches: [drink] };
  if (/\b(cold drink|soft drink|drink)\b/i.test(chunk) && !/1\.5|345|coke|pepsi|sprite/i.test(chunk)) {
    const drinks = items.filter((item) => /soft drink/i.test(item.name));
    if (drinks.length === 1) return { item: drinks[0], matches: drinks };
    if (drinks.length > 1) return { item: null, matches: drinks };
  }
  if (/\bpasta\b/i.test(chunk)) {
    const pastas = items.filter((item) => /pasta/i.test(item.name));
    const named = pastas.filter((item) => orderApi().normalizeText(chunk).includes(orderApi().normalizeText(item.name)));
    if (named.length === 1) return { item: named[0], matches: named };
    if (pastas.length > 1) return { item: null, matches: pastas };
  }
  const pizza = pizzaAlias(chunk, items);
  if (pizza && pizza.item) return pizza;
  if (pizza && pizza.matches.length > 1 && !/\b(tikka|fajita|pepperoni|margherita|supreme)\b/i.test(chunk)) {
    return pizza;
  }
  if (/\bbrownie\b/i.test(chunk)) {
    const brownie = items.find((item) => /brown/i.test(item.name));
    if (brownie) return { item: brownie, matches: [brownie] };
  }
  const matches = matchItems(chunk, items);
  if (unknownDishWord(chunk, matches.length ? matches : items)) {
    return { item: null, matches: [], unknown: true };
  }
  if (matches.length === 1) return { item: matches[0], matches };
  const size = sizeTokenOf(chunk);
  if (size && matches.length > 1) {
    const named = matches.filter((item) => normalizeText(item.name).includes(size) || normalizeText(chunk).includes(normalizeText(item.name)));
    if (named.length === 1) return { item: named[0], matches: named };
  }
  const exact = matches.filter((item) => normalizeText(chunk).includes(normalizeText(item.name)));
  if (exact.length === 1) return { item: exact[0], matches: exact };
  return { item: null, matches };
}

function leftoverDish(chunk) {
  return orderApi().normalizeText(rewriteSpokenOrder(chunk))
    .replace(/^(?:\d+|one|two|three|four|five|a|an)\s+/i, '')
    .trim();
}

function mergeLines(lines) {
  const merged = [];
  for (const line of lines) {
    const existing = merged.find((row) => row.itemId === line.itemId && row.size === line.size);
    if (existing) existing.quantity = Math.min(20, existing.quantity + line.quantity);
    else merged.push({ ...line });
  }
  return merged;
}

function ruleInterpret(body, { items = [], cart = [] } = {}) {
  const original = stripVoicePrefix(body);
  const rewritten = rewriteRomanUrdu(rewriteUrduOrder(rewriteUrduMessage(rewriteSpokenOrder(original))));
  const withoutGreeting = stripGreeting(rewritten) || rewritten;
  if (cancelAskOf(original) || cancelAskOf(withoutGreeting)) {
    return {
      original,
      rewrite: 'CANCEL',
      command: 'CANCEL',
      filters: null,
      delivery: null,
      lines: [],
      correctionQty: 0,
      unmatched: 0,
      resolved: true,
      source: 'rules',
    };
  }
  if (/^(menu|hours|help|cart|confirm|cancel|yes|no|hello|hi|hey|delivery|takeaway|repeat|points|reserve|best sellers)$/i.test(withoutGreeting)) {
    return {
      original,
      rewrite: withoutGreeting,
      filters: null,
      delivery: /^delivery$/i.test(withoutGreeting) ? { channel: 'delivery', address: '' } : null,
      lines: [],
      correctionQty: 0,
      unmatched: 0,
      resolved: true,
      source: 'rules',
    };
  }
  const filters = dietaryFiltersOf(original) || dietaryFiltersOf(withoutGreeting);
  const delivery = deliveryAskOf(original) || deliveryAskOf(withoutGreeting);
  const eta = etaAskOf(original) || etaAskOf(withoutGreeting);
  const dealAsk = /\b(deal|deals)\b/i.test(withoutGreeting) && !/\b(pizza|burger|fries)\b/i.test(withoutGreeting);
  const availability = availabilityAskOf(original) || availabilityAskOf(withoutGreeting);
  const correctionQty = correctionQtyOf(original);
  const notes = notesOf(`${original} ${withoutGreeting}`);
  const address = (delivery && delivery.address) || addressFromMessage(original) || addressFromMessage(withoutGreeting);
  const orderText = (address
    ? withoutGreeting.replace(address, ' ').replace(/\b(?:delivery address|address|pata)\s*(?:hai|is|:)?/ig, ' ')
    : withoutGreeting)
    .replace(/\s*[—,-]?\s*(actually|instead|i meant|make it|make that)\b.*$/i, '')
    .trim();
  const chunks = splitOrderChunks(orderText);
  const lines = [];
  const orderParts = [];
  const missing = [];
  let unmatched = 0;
  let ambiguous = 0;
  const skipDishMatch = Boolean(filters || eta || dealAsk || availability);
  if (!skipDishMatch) {
    for (const chunk of chunks) {
      if (/^(and|aur|or)$/i.test(chunk)) continue;
      if (notesOf(chunk).length && !/\b(pizza|burger|fries|salad|drink|pasta|sauce|roll|wings)\b/i.test(chunk)) continue;
      if (address && chunk.toLowerCase().includes(String(address).toLowerCase().slice(0, 12))) continue;
      const found = matchChunk(chunk, catalogItemsOf(items));
      const quantity = quantityFromChunk(chunk);
      if (found.item) {
        const line = {
          itemId: String(found.item.id || ''),
          name: found.item.name,
          quantity,
          size: orderApi().sizeTokenOf(chunk),
          notes: notesOf(chunk).join(', '),
        };
        lines.push(line);
        orderParts.push(canonicalOrder([line]));
      } else if (found.matches.length > 1) {
        ambiguous += 1;
        const size = orderApi().sizeTokenOf(chunk);
        if (/\bpizza\b/i.test(chunk) && !/\b(tikka|fajita|pepperoni|margherita|supreme|sicilian)\b/i.test(chunk)) {
          orderParts.push(`${quantity} pizza${size ? ` ${size}` : ''}`);
        } else {
          const dish = leftoverDish(chunk);
          orderParts.push(dish ? `${quantity} ${dish}` : chunk);
        }
      } else if (orderApi().normalizeText(chunk).length >= 4 && !deliveryAskOf(chunk)) {
        unmatched += 1;
        missing.push(chunk);
      }
    }
  }

  let merged = mergeLines(lines);
  if (notes.length && merged.length) {
    merged = merged.map((line) => ({ ...line, notes: [line.notes, notes.join(', ')].filter(Boolean).join(', ') }));
  }
  if (correctionQty && merged.length) {
    merged = merged.map((line, index) => (index === 0 ? { ...line, quantity: correctionQty } : line));
  } else if (
    correctionQty
    && cart.length
    && unmatched === 0
    && missing.length === 0
    && !/\b(burgers?|pizzas?|drinks?|fries|coke|pepsi)\b/i.test(original)
  ) {
    const last = cart[cart.length - 1];
    merged = [{ itemId: last.itemId, name: last.name, quantity: correctionQty, size: last.sizeName || '', updateCart: true }];
  } else if (correctionQty && ambiguous && !unmatched && orderParts.length) {
    orderParts[0] = orderParts[0].replace(/^\d+/, String(correctionQty));
    for (let index = 1; index < orderParts.length; index += 1) {
      if (leftoverDish(orderParts[index]) === leftoverDish(orderParts[0])) orderParts[index] = '';
    }
  }

  let orderRewrite = orderParts.filter(Boolean).join('\n');
  if (unmatched === 0 && ambiguous === 0 && merged.length) orderRewrite = canonicalOrder(merged);
  const partial = Boolean((merged.length || ambiguous) && unmatched > 0);
  const resolved = Boolean(
    eta
    || dealAsk
    || Boolean(availability)
    || (filters && (filters.excludeAllergens.length || filters.spice || filters.savory || filters.recommend || filters.vegetarian))
    || (delivery && (delivery.address || delivery.channel) && unmatched === 0 && !merged.length && !ambiguous)
    || (orderRewrite && unmatched === 0)
    || (merged.length && unmatched === 0 && ambiguous === 0)
    || (correctionQty && cart.length && merged.some((line) => line.updateCart))
    || partial,
  );

  return {
    original,
    rewrite: withoutGreeting,
    filters,
    delivery: delivery ? { ...delivery, address: address || delivery.address } : (address ? { channel: 'delivery', address } : null),
    eta: Boolean(eta),
    dealAsk: Boolean(dealAsk),
    availability: availability || null,
    lines: merged,
    orderRewrite,
    missing,
    correctionQty,
    unmatched,
    ambiguous,
    partial,
    resolved,
    source: 'rules',
  };
}

function dishAllowed(item, filters) {
  if (!filters) return true;
  const tags = allergensOf(item);
  for (const allergen of filters.excludeAllergens || []) {
    if (!hasAllergenTags(item)) return false;
    if (tags.includes(allergen)) return false;
  }
  const text = dishText(item);
  if (filters.spice === 'mild' && /\b(spicy|hot|peri peri|chilli|chili)\b/.test(text) && !/\b(mild|less spicy)\b/.test(text)) {
    return false;
  }
  if (filters.spice === 'spicy' && !/\b(spicy|hot|peri peri|chilli|chili|masala)\b/.test(text)) {
    return false;
  }
  if (filters.savory && /\b(sweet|dessert|ice cream|cake)\b/.test(text)) return false;
  if (filters.vegetarian && /\b(chicken|beef|mutton|pepperoni|tikka|kebab|kabab|wing|fish)\b/.test(text)) return false;
  return true;
}

function formatDietaryReply(items, filters) {
  const allowed = catalogItemsOf(items).filter((item) => dishAllowed(item, filters)).slice(0, 8);
  const tagged = catalogItemsOf(items).some((item) => hasAllergenTags(item));
  if (!allowed.length) {
    if ((filters.excludeAllergens || []).length && !tagged) {
      return 'I do not have allergen tags on the menu yet, so I cannot confirm a safe dish. Reply MENU, or ask staff before ordering.';
    }
    if ((filters.excludeAllergens || []).length) {
      return 'I can only confirm allergen safety for tagged dishes, and none of those match. Most of the menu is not tagged yet. Reply MENU, or ask staff before ordering.';
    }
    return 'I could not find a dish that matches that request. Reply MENU to see the catalog.';
  }
  const bits = [];
  if (filters.vegetarian) bits.push('vegetarian');
  if (filters.savory) bits.push('savory');
  if (filters.spice === 'mild') bits.push('less spicy');
  if (filters.spice === 'spicy') bits.push('spicy');
  for (const allergen of filters.excludeAllergens || []) bits.push(`no ${allergen}`);
  const title = bits.length ? `These dishes match ${bits.join(', ')}:` : 'These dishes may work:';
  const note = (filters.excludeAllergens || []).length
    ? '\n\nOnly dishes with allergen tags are listed. Untagged dishes are left out. Reply with a dish name to order.'
    : '\n\nReply with a dish name to order.';
  return `${title}\n${allowed.map((item, index) => `${index + 1}. ${formatMenuLine(item).replace('\n  ', ' — ')}`).join('\n')}${note}`;
}

function canonicalOrder(lines) {
  return (lines || []).map((line) => {
    const size = line.size && !normalizeName(line.name).includes(normalizeName(line.size)) ? ` ${line.size}` : '';
    const notes = line.notes ? `, ${line.notes}` : '';
    return `${line.quantity} ${line.name}${size}${notes}`;
  }).join('\n');
}

function normalizeName(value) {
  return String(value || '').toLowerCase();
}

function parseGuestPayload(raw) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') return null;
    const lines = Array.isArray(parsed.lines) ? parsed.lines.map((line) => ({
      name: String(line && line.name || '').trim(),
      quantity: Math.max(1, Math.min(20, Number(line && line.quantity) || 1)),
      size: String(line && line.size || '').trim(),
    })).filter((line) => line.name) : [];
    return {
      rewrite: String(parsed.rewrite || '').trim(),
      intent: String(parsed.intent || '').trim(),
      address: String(parsed.address || '').trim(),
      channel: String(parsed.channel || '').trim(),
      lines,
      unsure: parsed.unsure === true,
    };
  } catch {
    return { rewrite: text, intent: '', address: '', channel: '', lines: [], unsure: false };
  }
}

function compactCatalog(items = []) {
  return catalogItemsOf(items)
    .slice(0, 200)
    .map((item) => {
      const allergens = allergensOf(item);
      return [item.name, item.description || '', allergens.length ? `allergens:${allergens.join('/')}` : '']
        .filter(Boolean)
        .join(' | ');
    })
    .join('\n');
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Kashif interpret timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function messageText(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content.filter((part) => part && part.type === 'text').map((part) => String(part.text || '')).join('\n').trim();
  }
  return '';
}

function needsAi(rule, body) {
  if (rule.resolved && rule.unmatched === 0) return false;
  const text = String(body || '').trim();
  if (!text) return false;
  if (/^(menu|hours|help|cart|confirm|cancel|yes|no|delivery|takeaway)$/i.test(text)) return false;
  return true;
}

function applyAiPayload(rule, payload, items) {
  if (!payload || payload.unsure) return rule;
  const lines = [];
  for (const line of payload.lines || []) {
    const found = matchChunk(`${line.quantity} ${line.name} ${line.size}`.trim(), items);
    if (!found.item) return rule;
    lines.push({
      itemId: String(found.item.id || ''),
      name: found.item.name,
      quantity: line.quantity,
      size: line.size,
    });
  }
  const next = {
    ...rule,
    source: 'ai',
    rewrite: payload.rewrite || rule.rewrite,
    lines: lines.length ? mergeLines(lines) : rule.lines,
    unmatched: lines.length ? 0 : rule.unmatched,
  };
  if (payload.channel === 'delivery' || payload.address) {
    next.delivery = { channel: 'delivery', address: payload.address || (rule.delivery && rule.delivery.address) || '' };
  }
  if (payload.intent === 'recommend' && !next.filters) {
    next.filters = dietaryFiltersOf(rule.original) || { recommend: true, excludeAllergens: [], spice: '', savory: false };
  }
  next.orderRewrite = next.lines.length ? canonicalOrder(next.lines) : (payload.rewrite || rule.orderRewrite || '');
  if (rule.unmatched && !lines.length && payload.intent !== 'recommend') return rule;
  next.partial = Boolean(rule.partial && !lines.length);
  next.missing = lines.length ? [] : rule.missing;
  next.resolved = Boolean(next.filters || (next.delivery && next.delivery.address) || next.lines.length);
  return next;
}

async function askAi(rule, { items, pending, cart }, deps = {}) {
  if (deps.interpretGuestOrder) {
    return deps.interpretGuestOrder({ rule, items, pending, cart }, deps);
  }
  if (!getLimits().enabled) return null;
  try {
    assertAllowed();
  } catch {
    return null;
  }
  const complete = deps.chatCompletion || chatCompletion;
  try {
    const result = await withTimeout(complete({
      task: 'reporting',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You interpret a restaurant WhatsApp message.',
            'The guest may write English, Urdu script, or Roman Urdu.',
            'Reply with JSON only: {"intent":"order|recommend|delivery|command|unknown","rewrite":"...","channel":"","address":"","lines":[{"quantity":1,"name":"exact menu name","size":""}],"unsure":false}.',
            'Use exact dish names from the menu. Never invent a dish.',
            'If the guest names a dish or size that is not on the menu, set unsure true. Do not substitute a different dish or size.',
            'If the guest corrects a quantity, keep the final quantity only.',
            'If they greet and also ask for delivery, set channel to delivery and copy the location into address.',
            'If they ask for a recommendation or dietary restriction, set intent to recommend.',
            'Never claim a dish is allergen-safe unless the menu line lists allergen tags.',
            'Allowed rewrite commands: MENU, BEST SELLERS, CART, CONFIRM, CANCEL, REPEAT, YES, NO, DELIVERY, TAKEAWAY.',
            'If you cannot map the message, set unsure true.',
          ].join(' '),
        },
        {
          role: 'user',
          content: [
            `Message: ${rule.original}`,
            `Rule rewrite: ${rule.rewrite}`,
            `Cart: ${(cart || []).map((line) => `${line.quantity} x ${line.name}`).join(', ') || 'empty'}`,
            `Pending: ${pending && pending.kind || 'none'}`,
            `Menu:\n${compactCatalog(items)}`,
          ].join('\n\n'),
        },
      ],
    }), INTERPRET_TIMEOUT_MS);
    if (typeof deps.recordUse === 'function') await deps.recordUse();
    else await recordUse();
    return parseGuestPayload(messageText(
      result && result.choices && result.choices[0] && result.choices[0].message
        ? result.choices[0].message.content
        : '',
    ));
  } catch (err) {
    logger.warn('notifications.whatsapp.interpret', 'Kashif could not interpret a guest message', {
      error: err.message,
    });
    return null;
  }
}

async function interpretGuestMessage({ body, items = [], cart = [], pending = null } = {}, deps = {}) {
  const rule = ruleInterpret(body, { items, cart });
  if (!needsAi(rule, rule.rewrite) && !needsAi(rule, rule.original)) {
    return rule;
  }
  if (rule.filters && rule.filters.excludeAllergens.length) return rule;
  if (rule.eta || rule.dealAsk || rule.availability || rule.command) return rule;
  const payload = await askAi(rule, { items, pending, cart }, deps);
  return applyAiPayload(rule, payload, catalogItemsOf(items));
}

function rewriteFromInterpretation(interpreted) {
  if (!interpreted) return '';
  if (interpreted.command) return interpreted.command;
  if (interpreted.filters || interpreted.eta || interpreted.dealAsk || interpreted.availability) return interpreted.original || interpreted.rewrite || '';
  const order = (interpreted.resolved || interpreted.partial)
    ? (interpreted.orderRewrite || (interpreted.lines && interpreted.lines.length ? canonicalOrder(interpreted.lines) : ''))
    : '';
  if (interpreted.delivery && interpreted.delivery.address && order) {
    return `delivery ${interpreted.delivery.address}\n${order}`.trim();
  }
  if (order) return order;
  if (interpreted.delivery && interpreted.delivery.address) {
    return `delivery ${interpreted.delivery.address}`.trim();
  }
  if (interpreted.delivery) return 'DELIVERY';
  return interpreted.original || interpreted.rewrite || '';
}

module.exports = {
  INTERPRET_TIMEOUT_MS,
  dietaryFiltersOf,
  deliveryAskOf,
  rewriteRomanUrdu,
  correctionQtyOf,
  splitOrderChunks,
  ruleInterpret,
  dishAllowed,
  formatDietaryReply,
  availabilityAskOf,
  formatAvailabilityReply,
  familyQueryOf,
  parseGuestPayload,
  interpretGuestMessage,
  rewriteFromInterpretation,
  rewriteUrduOrder,
  hasUrduScript,
};
