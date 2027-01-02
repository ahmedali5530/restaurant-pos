'use strict';

/**
 * Turn spoken / TinyASR WhatsApp text into the short commands and dish
 * names the rule-based order matcher already understands.
 */

const NUMBER_WORDS = {
  zero: '0',
  oh: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
};

const ORDINAL_WORDS = {
  first: '1',
  second: '2',
  third: '3',
  fourth: '4',
  fifth: '5',
  sixth: '6',
  seventh: '7',
  eighth: '8',
  ninth: '9',
  tenth: '10',
};

const COMMAND_PHRASES = [
  [/^(?:show(?: me)?(?: the)? menu|the menu|menu please|what(?:'s| is) on the menu)$/i, 'MENU'],
  [/^(?:best sellers?|what(?:'s| is) popular|what do you recommend|recommendations?)$/i, 'BEST SELLERS'],
  [/^(?:my cart|the cart|show(?: me)?(?: the)? cart|what(?:'s| is) in (?:my|the) cart)$/i, 'CART'],
  [/^(?:confirm(?: the)? order|place(?: the)? order|that(?:'s| is) all|that is it|checkout|check out)$/i, 'CONFIRM'],
  [/^(?:cancel(?: the)? order|clear(?: the)? cart|start over)$/i, 'CANCEL'],
  [/^(?:repeat(?: that| the last order)?|same again|the usual)$/i, 'REPEAT'],
  [/^(?:delivery please|for delivery)$/i, 'DELIVERY'],
  [/^(?:takeaway please|for takeaway|pick(?: |-)up)$/i, 'TAKEAWAY'],
];

function stripVoicePrefix(body) {
  return String(body || '').replace(/^\[voice\]\s*/i, '').trim();
}

function digitOf(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (/^\d+$/.test(raw)) return raw;
  return NUMBER_WORDS[raw] || ORDINAL_WORDS[raw] || '';
}

function replaceSpokenCounts(text) {
  return String(text || '').replace(
    /\b(\d+|zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?:\s+(?:piece|pieces|pcs|pc)|(?:pieces|pcs))\b/gi,
    (_, count) => `${digitOf(count) || count}pc`,
  );
}

function replaceLeadingQuantity(text) {
  return String(text || '').replace(
    /^(one|two|three|four|five|six|seven|eight|nine|ten)\s+/i,
    (_, count) => `${digitOf(count)} `,
  );
}

function choiceIndexOf(text, optionCount = 0) {
  const token = String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!token) return 0;
  if (/^\d+$/.test(token)) {
    const index = Number(token);
    return index >= 1 && (!optionCount || index <= optionCount) ? index : 0;
  }
  const numbered = token.match(/^(?:option|number|choice|item)?\s*(\d+|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)$/);
  if (numbered) {
    const index = Number(digitOf(numbered[1]));
    return index >= 1 && (!optionCount || index <= optionCount) ? index : 0;
  }
  const ordinal = token.match(/^(?:the\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)(?:\s+(?:one|option|dish|item))?$/);
  if (ordinal) {
    const index = Number(digitOf(ordinal[1]));
    return index >= 1 && (!optionCount || index <= optionCount) ? index : 0;
  }
  return 0;
}

function commandPhraseOf(text) {
  const token = String(text || '').replace(/[.!?]+$/g, '').trim();
  for (const [pattern, command] of COMMAND_PHRASES) {
    if (pattern.test(token)) return command;
  }
  return '';
}

function rewriteSpokenOrder(body, pending = null) {
  let text = stripVoicePrefix(body);
  if (!text) return '';
  const command = commandPhraseOf(text);
  if (command) return command;
  text = replaceSpokenCounts(text);
  text = replaceLeadingQuantity(text);
  const kind = pending && pending.kind;
  if (kind === 'choose_item' || kind === 'choose_extra') {
    const options = kind === 'choose_item'
      ? (pending.options || [])
      : [];
    const choice = choiceIndexOf(text, options.length || 0);
    if (choice) return String(choice);
  }
  return text.split(/\n/).map((line) => line.replace(/[^\S\n]+/g, ' ').trim()).filter(Boolean).join('\n');
}

module.exports = {
  NUMBER_WORDS,
  ORDINAL_WORDS,
  stripVoicePrefix,
  digitOf,
  choiceIndexOf,
  rewriteSpokenOrder,
};
