'use strict';

/**
 * Interpret conversational WhatsApp orders.
 *
 * Rules run first: greetings, delivery asks, Roman Urdu quantities, multi-item
 * lines, corrections, and dietary filters. Kashif then reads every
 * conversational message with the cart, pending choice, delivery settings,
 * and recent chat so mixed Urdu or English asks can be mapped onto the live
 * menu and checkout facts.
 */

const logger = require('../../lib/logger');
const { chatCompletion } = require('../ai/ai.provider');
const { assertAllowed, recordUse, getLimits } = require('../ai/ai.quota');
const { rewriteSpokenOrder, stripVoicePrefix } = require('./whatsapp.speech');

function orderApi() {
  return require('./whatsapp.inbound.order');
}
const { rewriteUrduMessage, rewriteUrduOrder, hasUrduScript } = require('./whatsapp.urdu');
const { formatMenuLine, isSellableDish, startingPrice } = require('./whatsapp.catalog');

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
const SIZE_OR_FILLER = new Set([
  'small', 'medium', 'large', 'regular', 'family', 'party', 'please', 'order',
  'plate', 'plates', 'bowl', 'bowls', 'cup', 'cups', 'glass', 'glasses', 'serving', 'servings',
  'ghar', 'delivery', 'deliver',
]);

function catalogItemsOf(items) {
  return (Array.isArray(items) ? items : []).filter((item) => isSellableDish(item));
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
  const asking = /\b(recommend|suggest|something|kya milega|order something|allergic|vegetarian|what can i order|recommend kar|what'?s good|whats good|good today)\b/.test(text)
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
  if (/\b(less spicy|mild|not spicy|not too spicy|not very spicy|nothing too spicy|not too hot|kam spicy|medium spicy|spicy nahi|zyada spicy nahi)\b/.test(text)) filters.spice = 'mild';
  else if (/\bspicy\b/.test(text)) filters.spice = 'spicy';
  if (!filters.excludeAllergens.length && !filters.spice && !filters.savory && !filters.vegetarian && !asking) {
    return null;
  }
  if (!filters.recommend && !filters.excludeAllergens.length && !filters.spice && !filters.savory && !filters.vegetarian) return null;
  return filters;
}

function stripGreeting(body) {
  return String(body || '')
    .replace(/^(hi|hello|hey|salam|aoa|assalam(?:u| o)?\s*alaikum|good morning|good evening|good afternoon|ہیلو|سلام|السلام علیکم)[,!.\s]*/i, '')
    .trim();
}

function greetingOnly(body) {
  const text = String(body || '').trim();
  return Boolean(text) && !stripGreeting(text) && /^(hi|hello|hey|salam|aoa|assalam|good morning|good evening|good afternoon|ہیلو|سلام|السلام)/i.test(text);
}

function etaAskOf(body) {
  return /\b(kitni dair|kitni der|how long|eta|kab tak|kab milega)\b/i.test(String(body || ''))
    || /کتنی دیر|کب تک/.test(String(body || ''));
}

function chargesAskOf(body) {
  const text = String(body || '');
  return /\b(delivery charges?|delivery fee|delivery cost|charges? kya|kitn[aei] charges?|kitna charge)\b/i.test(text)
    || (/چارجز|چارج|فیس|کرایہ/.test(text) && /ڈیلیوری|ڈلیوری|\bdelivery\b/i.test(text));
}

function minimumAskOf(body) {
  const text = String(body || '');
  return /\b(minimum order|min(?:imum)? delivery|kam az kam)\b/i.test(text)
    || /کم از کم/.test(text);
}

function hoursAskOf(body) {
  const text = String(body || '');
  return /\b(opening hours|what time|kab khul|kab band|are you open)\b/i.test(text)
    || /کب کھل|کب بند|اوقات/.test(text);
}

function infoAskOf(body) {
  return Boolean(chargesAskOf(body) || minimumAskOf(body) || hoursAskOf(body) || etaAskOf(body));
}

function cancelAskOf(body) {
  const text = String(body || '').toLowerCase();
  if (/\b(coke|pepsi|sprite|burger|pizza|fries|drink|salad)\b/.test(text) && /\bcancel\b/.test(text) && !/\b(order|cart)\b/.test(text)) {
    return false;
  }
  return (/\b(cancel|clear)\b/.test(text) && /\b(order|cart)\b/.test(text))
    || (/^(cancel|clear)\b/.test(text.trim()) && !/\b(coke|pepsi|sprite)\b/.test(text));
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

function trimDeliveryAddress(address) {
  return String(address || '')
    .split(/\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i)[0]
    .split(/\b(?:today|tonight|tomorrow)\b/i)[0]
    .replace(/,?\s+\b(?:and\s+)?(?:(?:\d+|one|two|three|a|an)\s+)?(?:large|small|medium|regular\s+)?(?:pizza|burger|fries|coke|cola|drink|salad|pasta|wings|fajita|tikka)\b[\s\S]*$/i, '')
    .replace(/,?\s+\band\b\s+(?:\d+|one|two|three|a|an|large|small|medium)\b[\s\S]*$/i, '')
    .replace(/\b(?:at|to|in|for)\s*$/i, '')
    .replace(/[?.!,]+$/g, '')
    .trim();
}

function mixedPromptOf(body) {
  const text = String(body || '');
  const delivery = /\b(deliver|delivery|drop)\b/i.test(text) || /ڈیلیوری|ڈلیوری/.test(text);
  const dish = /\b(pizza|burger|fries|coke|cola|drink|salad|pasta|wings|fajita|tikka|roll)\b/i.test(text)
    || /\b\d+\s*ml\b/i.test(text);
  const timed = /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(text) || /\b(today|tonight|tomorrow)\b/i.test(text);
  return Boolean(delivery && (dish || timed));
}

function deliveryAskOf(body) {
  const text = stripGreeting(stripVoicePrefix(body));
  if (etaAskOf(text) || chargesAskOf(text) || minimumAskOf(text) || hoursAskOf(text)) return null;
  if (!/\b(deliver|delivery|drop)\b/i.test(text) && !/ڈیلیوری|ڈلیوری|ghar pe/.test(text)) return null;
  const labeled = addressFromMessage(text);
  const addressMatch = text.match(/\b(?:deliver(?:y)?|drop)(?:\s+\w+){0,4}?\s+(?:at|to|in|for)\s+(.+)$/i)
    || text.match(/\b(?:at|to)\s+(.+)$/i);
  let address = labeled || (addressMatch ? String(addressMatch[1] || '').replace(/[?.!]+$/g, '').trim() : '');
  address = trimDeliveryAddress(address);
  if (/^(me|us|you|there|here|order|a delivery order|delivery order|ghar|ghar pe|home|ghar pe delivery)$/i.test(address)) address = '';
  if (/^(place|start)\b/i.test(address)) address = '';
  return { channel: 'delivery', address };
}

function rewriteRomanUrdu(body) {
  let text = String(body || '').replace(/^[-*]\s*/, '').trim();
  if (!text) return '';
  if (addAllAskOf(text)) return text;
  text = text.replace(ROMAN_FILLER, ' ');
  text = text.replace(/\b(aik|ek|ik|do|teen|char|chaar|panch|paanch)\b/gi, (word, _all, offset, source) => {
    const next = String(source || '').slice(offset + word.length).trim().split(/\s+/)[0] || '';
    if (/^(you|u|we|they|i|not|it|this|that)\b/i.test(next)) return word;
    if (/^do$/i.test(word) && /^(you|u|we)\b/i.test(String(source || '').slice(0, offset).trim().split(/\s+/).pop() || '')) return word;
    return ROMAN_QTY[word.toLowerCase()] || word;
  });
  text = text.replace(/\baur\b/gi, ' and ');
  text = text.replace(/\bsaath\b/gi, ' and ');
  text = text.replace(/\blarge fries\b/gi, 'Fries Large');
  text = text.replace(/\bregular fries\b/gi, 'Fries Regular');
  text = text.replace(/\b1[\s.]*5\s*(?:l|ltr|liter|litre)\b/gi, '1.5 litre');
  text = text.replace(PLURAL_DISH, (word) => word.toLowerCase().replace(/s$/, ''));
  return text
    .split(/\n/)
    .map((line) => line.replace(/\s+,/g, ',').replace(/\s+([.!?])/g, '$1').replace(/[^\S\n]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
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
  const comments = orderApi().dishCommentsOf(body);
  return comments ? comments.split(', ').filter(Boolean) : [];
}

function splitOrderChunks(body) {
  const text = String(body || '').trim();
  if (!text) return [];
  return text
    .replace(/\b(?:oh|and)\s+and\b/gi, ' and ')
    .replace(/\boh and\b/gi, ' and ')
    .replace(/\balso add\b/gi, ' and ')
    .replace(/\bsaath mein\b/gi, ' and ')
    .replace(/[^\S\n]+/g, ' ')
    .split(/\n+|;\s*|[.?!]\s+|\s*,\s*|\s+\bor\b\s+|\s+\band\b\s+|\s+\baur\b\s+|\s+\bwith\b\s+(?=(?:a |an |one |1 )?(?:fries|drink|salad|wings|roll)\b)/i)
    .map((part) => part.replace(/\s*[—,-]?\s*(actually|instead|i meant).*$/i, '').replace(/^(?:and|oh|aur)\s+/i, '').trim())
    .filter((part) => part && !/^(and|aur|or|with|oh)$/i.test(part));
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
    const folded = token.replace(/paneer/g, 'panner');
    return ![...vocab].some((name) => {
      const foldedName = name.replace(/paneer/g, 'panner');
      return foldedName.includes(folded) || folded.includes(foldedName);
    });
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

function budgetAskOf(body) {
  const text = String(body || '');
  const match = text.match(/\b(?:under|below|less than|up to|upto|budget(?: of)?|how about|around)\s*(?:rs\.?|pkr)?\s*(\d{2,5})\b/i)
    || text.match(/\b(?:anything|something|dish|dishes)\s+(?:under|below)\s+(\d{2,5})\b/i);
  if (!match) return null;
  const max = Number(match[1]);
  return max > 0 ? { max } : null;
}

function budgetFit(item, max) {
  const base = Number(item && item.price || 0);
  if (base > 0 && base <= max) return { price: base, size: '' };
  let best = null;
  for (const group of Array.isArray(item && item.groups) ? item.groups : []) {
    for (const modifier of group.modifiers || []) {
      const price = Number(modifier && modifier.price || 0) + (base > 0 ? base : 0);
      if (!(price > 0) || price > max) continue;
      if (!best || price > best.price) best = { price, size: String(modifier.name || '').trim() };
    }
  }
  return best;
}

const LIST_ORDER_HINT = 'Reply with a number, a dish name, or add all.';

function budgetMatches(items, budget) {
  const max = Number(budget && budget.max || 0);
  return catalogItemsOf(items)
    .map((item) => ({ item, fit: budgetFit(item, max) }))
    .filter((row) => row.fit)
    .slice(0, 8);
}

function formatBudgetReply(items, budget) {
  const max = Number(budget && budget.max || 0);
  const matches = budgetMatches(items, budget);
  if (!matches.length) {
    return `I could not find a dish for a budget of ${max}. Reply MENU to see the catalog.`;
  }
  const lines = matches.map((row, index) => {
    const size = row.fit.size ? ` ${row.fit.size}` : '';
    return `${index + 1}. ${row.item.name}${size} — ${String(row.fit.price).replace(/\.00$/, '')}`;
  });
  return `These dishes fit a budget of ${max}:\n${lines.join('\n')}\n\n${LIST_ORDER_HINT}`;
}

function addAllAskOf(body) {
  const raw = String(body || '').trim();
  if (!raw) return false;
  let text = raw.toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
  text = text
    .replace(/^(please|pls|plz|haan|han|ji|yes|ok|okay|acha|theek)\s+/, '')
    .replace(/\s+(please|pls|plz|ji|bhai|yaar)$/, '')
    .trim();
  const cores = new Set([
    'all', 'everything', 'them', 'these', 'those', 'them all', 'these all',
    'all of them', 'all of these', 'all of those', 'all of it', 'the lot',
    'the whole list', 'the whole lot', 'both', 'dono', 'sab', 'sab kuch',
    'saari', 'sari', 'sara', 'sare', 'saare', 'saara', 'poora', 'pura',
    'ye sab', 'yeh sab', 'in sab', 'inko', 'inhein', 'unhein',
  ]);
  if (cores.has(text)) return true;
  const stripped = text
    .replace(/^(please )?(yes )?(add|order|take|put|give me|include|i will take|i ll take|ill take)\s+/, '')
    .replace(/\s+(to the cart|to cart|in the cart|in cart|into the cart|into cart|in the basket)$/, '')
    .replace(/\s+(karo|kar do|kar den|daal do|dal do|de do|le lo|add karo|cart mein daal do|cart me daal do|cart mein add karo)$/, '')
    .replace(/\s+(ko|ko bhi)$/, '')
    .trim();
  if (cores.has(stripped) || cores.has(stripped.replace(/^(ye |yeh |in )/, ''))) return true;
  if (/^(ye |yeh |in )?(sab|sab kuch|saari|sari|sara|sare|saare|saara|poora|pura|dono)(\s+ko)?(\s+(add|daal|dal|de|le|order)(\s+(karo|kar do|do))?)?$/.test(text)) {
    return true;
  }
  const urdu = raw.replace(/[۔.!?؟]+$/u, '').replace(/\s+/g, ' ').trim();
  return /^(سب|سب کچھ|ساری|سارے|سب کو)(\s+(ایڈ کرو|ایڈ کر دو|ڈال دو|دے دو|لے لو|کارٹ میں ڈال دو|کارٹ میں ایڈ کرو))?$/.test(urdu);
}

function wantsListedAdd(body) {
  const text = String(body || '');
  return addAllAskOf(text)
    || /\b(add|order|take|put|include|daal|dal|de do|le lo)\b.+\b(all|everything|them|these|those|sab|sab kuch|dono)\b/i.test(text)
    || /\b(all|everything|sab|sab kuch)\b.+\b(under|below|andar|kam)\b/i.test(text)
    || /\b(under|below)\b.+\b(all|everything|sab|sab kuch)\b/i.test(text);
}

function listedOptionsFromReply(text, items) {
  const lines = String(text || '').split('\n');
  const options = [];
  for (const line of lines) {
    const match = line.match(/^\s*\d+\.\s+(.+?)(?:\s+[—-]\s+.*)?$/);
    if (!match) continue;
    const label = match[1].trim();
    const size = orderApi().sizeTokenOf(label);
    const name = size ? label.replace(new RegExp(`\\b${size}\\b`, 'i'), '').trim() : label;
    const found = catalogItemsOf(items).find((item) => String(item.name || '').toLowerCase() === name.toLowerCase())
      || catalogItemsOf(items).find((item) => label.toLowerCase().startsWith(String(item.name || '').toLowerCase()));
    if (!found) continue;
    options.push({
      itemId: String(found.id || ''),
      name: found.name,
      categories: found.categories,
      sizeToken: size || '',
    });
  }
  return options;
}

function availabilityAskOf(body) {
  const text = String(body || '').trim();
  if (!text || infoAskOf(text)) return null;
  const family = familyQueryOf(text);
  const bare = /^(?:or\s+)?(?:soups?|burgers?|pizzas?|drinks?|pastas?|desserts?|salads?|fries|deals?|rolls?|wings?|sandwiches?)\??$/i.test(text);
  const asking = bare
    || /\b(do\w{0,3}\s*(?:you|u) have|have you got|is there|are there|available|how much|price|kya (?:aap ke? paas|hai)|hai kya|mil(?:ega|ti|ta)|kn kn s[ei]|kon kon s[ei]|kya kya|aap ke? paas)\b/i.test(text)
    || (/^(?:or\s+)?[a-z][a-z\s-]{2,40}\?$/i.test(text) && Boolean(family))
    || /کیا آپ کے پاس|آپ کے پاس|کون کون|کیا کیا|ہے کیا/.test(text);
  if (!asking) return null;
  const query = family || text
    .replace(/\b(do+\s*(?:you|u) have|do+you have|doyou have|have you got|is there|are there|any|available|how much|price|please|kya|aap ke? paas|hai|kn kn s[ei]|kon kon s[ei]|kya kya|or|hain|hai|large|small|medium|one)\b/gi, ' ')
    .replace(/[?.!]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (query.length < 3) return null;
  return { query, size: orderApi().sizeTokenOf(text) };
}

function availabilityMatches(query, items) {
  const needle = String(query || '').toLowerCase().replace(/s$/, '');
  if (needle.length < 3) return [];
  return catalogItemsOf(items).filter((item) => {
    const text = dishText(item);
    return text.includes(needle) || text.includes(String(query || '').toLowerCase());
  });
}

function availabilityPrice(item, sizeToken) {
  const size = sizeToken ? orderApi().findSize(item, sizeToken) : null;
  const amount = Number(item && item.price || 0) + Number(size && size.modifier && size.modifier.price || 0);
  if (!Number.isFinite(amount) || amount <= 0) return '';
  return amount.toFixed(2).replace(/\.00$/, '');
}

function formatAvailabilityReply(query, items, sizeToken = '') {
  const matches = availabilityMatches(query, items).slice(0, 16);
  if (!matches.length) {
    return `We do not have ${query} on the menu. Reply MENU to see the catalog.`;
  }
  const lines = matches.map((item, index) => {
    const price = availabilityPrice(item, sizeToken) || (startingPrice(item) ? String(startingPrice(item)).replace(/\.00$/, '') : '');
    const size = sizeToken && availabilityPrice(item, sizeToken) ? ` ${sizeToken}` : '';
    const from = !size && !(Number(item.price) > 0) && price ? 'from ' : '';
    return `${index + 1}. ${item.name}${size}${price ? ` — ${from}${price}` : ''}`;
  });
  return `Yes, these are on the menu:\n${lines.join('\n')}\n\n${LIST_ORDER_HINT}`;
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

function editDistance(left, right) {
  const a = String(left || '');
  const b = String(right || '');
  const rows = Array.from({ length: a.length + 1 }, (_, index) => [index]);
  for (let column = 0; column <= b.length; column += 1) rows[0][column] = column;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
    }
  }
  return rows[a.length][b.length];
}

function correctDishTypos(text, items) {
  const vocab = [...new Set(catalogItemsOf(items).flatMap((item) => orderApi().tokensOf(item.name)))]
    .filter((token) => token.length >= 4);
  return String(text || '').replace(/\b[\p{L}]{5,}\b/gu, (token) => {
    const lower = token.toLowerCase();
    if (vocab.includes(lower)) return token;
    let best = '';
    let bestDist = 99;
    let ties = 0;
    for (const word of vocab) {
      const dist = editDistance(lower, word);
      const limit = lower.length >= 7 || word.length >= 7 ? 2 : 1;
      if (dist <= 0 || dist > limit) continue;
      if (dist < bestDist) {
        best = word;
        bestDist = dist;
        ties = 1;
      } else if (dist === bestDist) {
        ties += 1;
      }
    }
    return ties === 1 ? best : token;
  });
}

function matchChunk(chunk, items) {
  const { matchItems, normalizeText, sizeTokenOf } = orderApi();
  chunk = correctDishTypos(chunk, items);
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
  const rewritten = correctDishTypos(
    rewriteRomanUrdu(rewriteUrduOrder(rewriteUrduMessage(rewriteSpokenOrder(original)))),
    items,
  );
  const withoutGreeting = greetingOnly(rewritten) ? '' : (stripGreeting(rewritten) || rewritten);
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
  if (greetingOnly(original) || greetingOnly(rewritten)) {
    return {
      original,
      rewrite: 'hello',
      command: undefined,
      filters: null,
      delivery: null,
      lines: [],
      correctionQty: 0,
      unmatched: 0,
      resolved: true,
      source: 'rules',
    };
  }
  if (addAllAskOf(original) || addAllAskOf(withoutGreeting)) {
    return {
      original,
      rewrite: original,
      command: undefined,
      filters: null,
      delivery: null,
      lines: [],
      correctionQty: 0,
      unmatched: 0,
      resolved: true,
      addAllAsk: true,
      source: 'rules',
    };
  }
  const commandToken = withoutGreeting.replace(/\s+/g, ' ').trim();
  if (/^(menu|hours|help|cart|confirm|cancel|yes|no|hello|hi|hey|delivery|delivery menu|menu delivery|takeaway|repeat|points|reserve|best sellers)$/i.test(commandToken)) {
    const deliveryMenu = /^(delivery menu|menu delivery)$/i.test(commandToken);
    return {
      original,
      rewrite: deliveryMenu ? 'DELIVERY\nMENU' : commandToken,
      command: deliveryMenu ? 'DELIVERY\nMENU' : undefined,
      filters: null,
      delivery: /^(delivery|delivery menu|menu delivery)$/i.test(commandToken) ? { channel: 'delivery', address: '' } : null,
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
  const chargesAsk = chargesAskOf(original) || chargesAskOf(withoutGreeting);
  const minimumAsk = minimumAskOf(original) || minimumAskOf(withoutGreeting);
  const hoursAsk = hoursAskOf(original) || hoursAskOf(withoutGreeting);
  const dealAsk = /\b(deal|deals)\b/i.test(withoutGreeting) && !/\b(pizza|burger|fries)\b/i.test(withoutGreeting);
  const budgetAsk = budgetAskOf(original) || budgetAskOf(withoutGreeting);
  const commentAsk = notesOf(original).join(', ');
  const availability = budgetAsk ? null : (availabilityAskOf(original) || availabilityAskOf(withoutGreeting));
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
  const askedText = `${original} ${withoutGreeting}`;
  const orderAsk = /\b(\d+|two|can i have|can i get|i want|please)\b/i.test(askedText)
    || (/\bone\b/i.test(askedText) && !/\b(?:the|this|that)\s+(?:small|medium|large|regular)?\s*one\b/i.test(askedText))
    || /ایک|دو|تین|مل سکتا|چاہیے|دے دیں|بھیج/.test(original);
  const commentOnly = Boolean(commentAsk) && !/\b(pizza|burger|fries|salad|drink|pasta|sauce|roll|wings|sandwich)\b/i.test(original);
  const skipDishMatch = Boolean(filters || eta || chargesAsk || minimumAsk || hoursAsk || dealAsk || budgetAsk || commentOnly || (availability && !orderAsk));
  if (!skipDishMatch) {
    for (const chunk of chunks) {
      if (/^(and|aur|or)$/i.test(chunk)) continue;
      if (/^(ghar pe|ghar|home|delivery|ghar pe delivery)$/i.test(chunk)) continue;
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
    const target = merged.find((line) => !/\b(fries|drink|sauce|raita)\b/i.test(line.name)) || merged[0];
    target.notes = [target.notes, notes.join(', ')].filter(Boolean).join(', ');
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
  if (unmatched === 0 && merged.length) {
    const extras = orderParts.filter((part) => !merged.some((line) => part.toLowerCase().includes(String(line.name || '').toLowerCase())));
    orderRewrite = [canonicalOrder(merged), ...extras].filter(Boolean).join('\n');
  }
  const partial = Boolean((merged.length || ambiguous) && unmatched > 0);
  const orderingNamedDish = merged.length > 0 && orderAsk;
  const availabilityAsk = orderingNamedDish ? null : availability;
  const resolved = Boolean(
    eta
    || chargesAsk
    || minimumAsk
    || hoursAsk
    || dealAsk
    || Boolean(budgetAsk)
    || Boolean(commentOnly)
    || Boolean(availabilityAsk)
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
    chargesAsk: Boolean(chargesAsk),
    minimumAsk: Boolean(minimumAsk),
    hoursAsk: Boolean(hoursAsk),
    dealAsk: Boolean(dealAsk),
    budgetAsk: budgetAsk || null,
    commentAsk: commentOnly ? commentAsk : '',
    availability: availabilityAsk || null,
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

function pickRecommended(items, filters, limit = 8) {
  const allowed = catalogItemsOf(items).filter((item) => dishAllowed(item, filters));
  const ranked = [...allowed].sort((left, right) => {
    const drinkLeft = /\b(drink|water|cola)\b/i.test(`${left.name} ${(left.categories || []).map((row) => row && row.name || row).join(' ')}`) ? 1 : 0;
    const drinkRight = /\b(drink|water|cola)\b/i.test(`${right.name} ${(right.categories || []).map((row) => row && row.name || row).join(' ')}`) ? 1 : 0;
    return drinkLeft - drinkRight
      || Number(left.priority || 0) - Number(right.priority || 0)
      || String(left.name || '').localeCompare(String(right.name || ''));
  });
  const picked = [];
  const seen = new Set();
  for (const item of ranked) {
    const category = String((item.categories || [])[0] && ((item.categories || [])[0].name || (item.categories || [])[0]) || item.name).toLowerCase();
    if (seen.has(category)) continue;
    seen.add(category);
    picked.push(item);
    if (picked.length >= limit) return picked;
  }
  for (const item of ranked) {
    if (picked.includes(item)) continue;
    picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
}

function formatDietaryReply(items, filters) {
  const allowed = pickRecommended(items, filters);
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
    ? `\n\nOnly dishes with allergen tags are listed. Untagged dishes are left out. ${LIST_ORDER_HINT}`
    : `\n\n${LIST_ORDER_HINT}`;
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
      intent: String(parsed.intent || '').trim().toLowerCase(),
      address: String(parsed.address || '').trim(),
      channel: String(parsed.channel || '').trim(),
      when: String(parsed.when || '').trim(),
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

function exactCommandOf(text) {
  return /^(menu|hours|help|cart|confirm|cancel|yes|no|delivery|takeaway|repeat|points|reserve|best sellers)$/i.test(String(text || '').trim());
}

function mechanicalPending(pending, body) {
  const token = String(body || '').trim();
  const kind = pending && pending.kind;
  if (['choose_item', 'choose_size', 'choose_extra'].includes(kind) && /^\d+$/.test(token)) return true;
  if (kind === 'choose_item' && addAllAskOf(token)) return true;
  if (['upsell', 'repeat'].includes(kind) && /^(yes|no)$/i.test(token)) return true;
  return false;
}

function needsAi(rule, body, pending = null) {
  const text = String(body || '').trim();
  if (!text) return false;
  if (rule && rule.addAllAsk) return false;
  if (mechanicalPending(pending, text) || mechanicalPending(pending, rule && rule.rewrite)) return false;
  if (exactCommandOf(text) || exactCommandOf(rule && rule.rewrite) || exactCommandOf(rule && rule.original)) return false;
  return true;
}

function applyAiPayload(rule, payload, items) {
  if (!payload || payload.unsure) return rule;
  const infoIntent = ['charges', 'hours', 'eta', 'minimum', 'availability'].includes(payload.intent);
  if (infoIntent) {
    return {
      ...rule,
      source: 'ai',
      rewrite: payload.rewrite || rule.original || rule.rewrite,
      delivery: null,
      lines: [],
      orderRewrite: '',
      unmatched: 0,
      missing: [],
      partial: false,
      resolved: true,
      chargesAsk: payload.intent === 'charges',
      hoursAsk: payload.intent === 'hours',
      minimumAsk: payload.intent === 'minimum',
      eta: payload.intent === 'eta',
      availability: payload.intent === 'availability'
        ? (rule.availability || availabilityAskOf(rule.original) || { query: payload.rewrite || rule.original })
        : null,
      filters: null,
    };
  }
  const lines = [];
  let ambiguous = 0;
  for (const line of payload.lines || []) {
    const found = matchChunk(`${line.quantity} ${line.name} ${line.size}`.trim(), items);
    if (found.item) {
      lines.push({
        itemId: String(found.item.id || ''),
        name: found.item.name,
        quantity: line.quantity,
        size: line.size,
      });
      continue;
    }
    if (found.matches && found.matches.length > 1) {
      ambiguous += 1;
      lines.push({
        itemId: '',
        name: line.name,
        quantity: line.quantity,
        size: line.size,
      });
      continue;
    }
    return rule;
  }
  const next = {
    ...rule,
    source: 'ai',
    rewrite: payload.rewrite || rule.rewrite,
    lines: lines.length ? mergeLines(lines.filter((line) => line.itemId)) : rule.lines,
    unmatched: lines.length ? 0 : rule.unmatched,
    ambiguous: ambiguous || rule.ambiguous,
    when: payload.when || '',
  };
  if (lines.some((line) => !line.itemId)) next.lines = lines;
  if (payload.channel === 'delivery' || payload.address) {
    next.delivery = {
      channel: 'delivery',
      address: trimDeliveryAddress(
        /^(ghar pe|ghar|home|delivery)$/i.test(String(payload.address || '').trim())
          ? ((rule.delivery && rule.delivery.address) || '')
          : (payload.address || (rule.delivery && rule.delivery.address) || ''),
      ),
    };
  }
  if (payload.intent === 'recommend' && !next.filters) {
    next.filters = dietaryFiltersOf(rule.original) || { recommend: true, excludeAllergens: [], spice: '', savory: false };
  }
  next.orderRewrite = lines.length ? canonicalOrder(lines) : (payload.rewrite || rule.orderRewrite || '');
  if (rule.unmatched && !lines.length && !['recommend', 'delivery', 'command'].includes(payload.intent)) return rule;
  next.partial = false;
  next.missing = lines.length ? [] : rule.missing;
  next.resolved = Boolean(next.filters || (next.delivery && next.delivery.address) || next.lines.length || next.orderRewrite);
  return next;
}

function checkoutContextText(checkout = {}, hours = '') {
  const settings = checkout && typeof checkout === 'object' ? checkout : {};
  const bits = [];
  if (settings.enableDelivery === false) bits.push('Delivery is turned off.');
  else bits.push('Delivery is enabled.');
  if (Number(settings.deliveryCharges) > 0) bits.push(`Delivery charges are ${settings.deliveryCharges}.`);
  else if (settings.deliveryCharges === 0) bits.push('Delivery charges are 0.');
  if (Number(settings.deliveryTime) > 0) bits.push(`Delivery usually takes ${settings.deliveryTime} minutes.`);
  if (Number(settings.minimumOrder) > 0) bits.push(`Minimum delivery order is ${settings.minimumOrder}.`);
  if (hours) bits.push(hours);
  return bits.join(' ') || 'Delivery settings are not loaded.';
}

function recentMessagesText(messages = []) {
  return (Array.isArray(messages) ? messages : [])
    .slice(-8)
    .map((row) => `${row && row.direction === 'out' ? 'Restaurant' : 'Guest'}: ${String(row && row.body || '').replace(/\s+/g, ' ').trim()}`)
    .filter((line) => line.length > 12)
    .join('\n');
}

async function askAi(rule, { items, pending, cart, fulfillment, checkout, messages, hours } = {}, deps = {}) {
  if (deps.interpretGuestOrder) {
    return deps.interpretGuestOrder({ rule, items, pending, cart, fulfillment, checkout, messages, hours }, deps);
  }
  if (!getLimits().enabled) return null;
  try {
    assertAllowed();
  } catch {
    return null;
  }
  const complete = deps.chatCompletion || chatCompletion;
  const request = {
    task: 'reporting',
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
          'You interpret a restaurant WhatsApp message.',
          'The guest may write English, Urdu script, or Roman Urdu.',
          'Reply with JSON only: {"intent":"order|recommend|delivery|command|charges|hours|eta|minimum|availability|unknown","rewrite":"...","channel":"","address":"","when":"","lines":[{"quantity":1,"name":"exact menu name","size":""}],"unsure":false}.',
          'Read the guest message with the cart, pending choice, delivery settings, and recent chat.',
          'Normalize mixed requests into separate address, time, and dish lines.',
          'Put only the delivery location in address. Do not include dishes, quantities, or clock times in address.',
          'If they ask for a clock time such as 10:00 am today, copy that phrase into when.',
          'rewrite should be delivery ADDRESS, then one dish per line such as 1 Chicken Fajita Large.',
          'If they ask delivery charges, fees, hours, ETA, or the minimum order, set that intent and leave lines empty. Do not treat those questions as a delivery order.',
          'Phrases such as ghar pe delivery mean home delivery. Do not put ghar pe in address.',
          'If a named dish is not on the menu, set unsure true. Do not replace it with a different dish.',
          'If the guest names two dishes, return both lines with their quantities.',
          'Correct obvious dish typos such as burget to burger when that dish is on the menu.',
          'If they ask what is good and not too spicy, set intent to recommend. Do not treat not too spicy as a spicy request.',
          'If they ask whether a dish or category is available, or how much a size costs, set intent to availability. Do not turn that question into an order.',
          'Keep notes such as no mayo or extra cheese on the dish they belong to.',
          'Use exact dish names from the menu. Never invent a dish, price, charge, or hour.',
          'If a dish name matches more than one menu item, still return that shared menu name and the size.',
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
          `Fulfillment: ${fulfillment && fulfillment.orderType || 'none'}${fulfillment && fulfillment.address ? ` at ${fulfillment.address}` : ''}`,
          `Checkout: ${checkoutContextText(checkout, hours)}`,
          `Recent chat:\n${recentMessagesText(messages) || 'none'}`,
          `Menu:\n${compactCatalog(items)}`,
        ].join('\n\n'),
      },
    ],
  };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await withTimeout(complete(request), INTERPRET_TIMEOUT_MS);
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
        attempt: attempt + 1,
      });
    }
  }
  return null;
}

async function interpretGuestMessage({
  body,
  items = [],
  cart = [],
  pending = null,
  fulfillment = null,
  checkout = null,
  messages = [],
  hours = '',
} = {}, deps = {}) {
  const rule = ruleInterpret(body, { items, cart });
  if (!needsAi(rule, rule.rewrite, pending) && !needsAi(rule, rule.original, pending)) {
    return rule;
  }
  if (rule.addAllAsk) return rule;
  if (rule.filters && rule.filters.excludeAllergens.length) return rule;
  const payload = await askAi(rule, {
    items,
    pending,
    cart,
    fulfillment,
    checkout,
    messages,
    hours,
  }, deps);
  if (rule.budgetAsk || rule.commentAsk) return rule;
  if (rule.availability || rule.filters || rule.chargesAsk || rule.hoursAsk || rule.eta || rule.minimumAsk || rule.dealAsk) {
    const intent = payload && !payload.unsure ? payload.intent : '';
    const agrees = (rule.chargesAsk && intent === 'charges')
      || (rule.hoursAsk && intent === 'hours')
      || (rule.eta && intent === 'eta')
      || (rule.minimumAsk && intent === 'minimum')
      || (rule.availability && intent === 'availability')
      || (rule.filters && intent === 'recommend')
      || (rule.dealAsk && intent === 'recommend');
    return agrees ? applyAiPayload(rule, payload, catalogItemsOf(items)) : rule;
  }
  const next = applyAiPayload(rule, payload, catalogItemsOf(items));
  if (rule.unmatched === 0 && rule.orderRewrite && /\b(no mayo|extra cheese|no onions?)\b/i.test(rule.orderRewrite)
    && !/\b(no mayo|extra cheese|no onions?)\b/i.test(String(next.orderRewrite || ''))) {
    next.orderRewrite = rule.orderRewrite;
    next.lines = rule.lines;
    next.unmatched = rule.unmatched;
    next.missing = rule.missing;
    next.ambiguous = rule.ambiguous;
    next.partial = rule.partial;
    next.resolved = rule.resolved;
  }
  return next;
}

function rewriteFromInterpretation(interpreted) {
  if (!interpreted) return '';
  if (interpreted.command) return interpreted.command;
  if (interpreted.addAllAsk) return interpreted.original || interpreted.rewrite || '';
  if (interpreted.filters || interpreted.eta || interpreted.chargesAsk || interpreted.minimumAsk || interpreted.hoursAsk || interpreted.dealAsk || interpreted.availability || interpreted.budgetAsk || interpreted.commentAsk) {
    return interpreted.original || interpreted.rewrite || '';
  }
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
  mixedPromptOf,
  chargesAskOf,
  minimumAskOf,
  hoursAskOf,
  rewriteRomanUrdu,
  correctDishTypos,
  correctionQtyOf,
  splitOrderChunks,
  ruleInterpret,
  dishAllowed,
  formatDietaryReply,
  availabilityAskOf,
  formatAvailabilityReply,
  budgetAskOf,
  formatBudgetReply,
  budgetMatches,
  addAllAskOf,
  wantsListedAdd,
  listedOptionsFromReply,
  familyQueryOf,
  parseGuestPayload,
  interpretGuestMessage,
  rewriteFromInterpretation,
  rewriteUrduOrder,
  hasUrduScript,
};
