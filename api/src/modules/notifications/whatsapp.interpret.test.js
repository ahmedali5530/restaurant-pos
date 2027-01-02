'use strict';

/**
 * Rule interpretation for conversational WhatsApp orders.
 *
 *   bun test src/modules/notifications/whatsapp.interpret.test.js
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  ruleInterpret,
  rewriteRomanUrdu,
  formatDietaryReply,
  formatAvailabilityReply,
  formatBudgetReply,
  interpretGuestMessage,
  rewriteFromInterpretation,
  addAllAskOf,
  wantsListedAdd,
  listedOptionsFromReply,
} = require('./whatsapp.interpret');

const catalog = [
  { id: 'menu_item:zinger', name: 'Zinger Burger', price: 450, available: true, description: 'Crispy savory chicken burger', allergens: ['gluten'] },
  { id: 'menu_item:chicken-burger', name: 'Chicken Burger', price: 399, available: true, description: 'Mild grilled chicken', allergens: ['gluten'] },
  { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true, description: 'Savory salted fries', allergens: [] },
    { id: 'menu_item:salad', name: 'Cresto Salad', price: 799, available: true, description: 'Savory greens, less spicy', allergens: [] },
    { id: 'menu_item:gf-bowl', name: 'Garden Bowl', price: 650, available: true, description: 'Savory mild bowl', allergens: [] },
  { id: 'menu_item:tikka', name: 'Chicken Tikka', price: 699, available: true, description: 'Spicy grilled chicken', allergens: ['dairy'] },
  { id: 'menu_item:water', name: 'Small Water', price: 100, available: true, description: 'Still water', allergens: [] },
];

test('keeps delivery and menu together after an Urdu rewrite', () => {
  const interpreted = ruleInterpret('DELIVERY\nMENU', { items: catalog });
  assert.equal(interpreted.resolved, true);
  assert.equal(interpreted.unmatched, 0);
  assert.equal(rewriteFromInterpretation(interpreted), 'DELIVERY\nMENU');
});

test('keeps normalized delivery and dish lines on separate lines', () => {
  assert.equal(
    rewriteRomanUrdu('delivery DHA Phase 7\n1 Chicken Fajita Large\n1 Soft Drink 345ml'),
    'delivery DHA Phase 7\n1 Chicken Fajita Large\n1 Soft Drink 345ml',
  );
});

test('rewrites Roman Urdu quantities and sides', () => {
  assert.equal(
    rewriteRomanUrdu('Yaar do zinger burgers bhej do, aur saath mein aik large fries bhi.'),
    '2 zinger burger, and 1 Fries Large.',
  );
  assert.equal(rewriteRomanUrdu('do you have soups?'), 'do you have soups?');
});

test('adds a named Urdu dish instead of treating can-I-get as availability', () => {
  const interpreted = ruleInterpret('ہیلو، کیا مجھے ایک پالک پنیر مل سکتا ہے؟', {
    items: [{ id: 'menu_item:palak', name: 'palak panner', price: 100, available: true }],
  });
  assert.equal(interpreted.availability, null);
  assert.equal(interpreted.lines[0].name, 'palak panner');
  assert.match(rewriteFromInterpretation(interpreted), /palak panner/i);
});

test('treats do you have soups as an availability question', () => {
  const interpreted = ruleInterpret('do you have soups?', {
    items: [
      { id: 'menu_item:salad', name: 'Fresh Salad', price: 799, available: true },
    ],
  });
  assert.ok(interpreted.availability);
  assert.match(interpreted.availability.query, /soup/i);
  assert.equal(interpreted.unmatched, 0);
});

test('lists burgers for a category ask and a Roman Urdu availability question', () => {
  const items = [
    { id: 'menu_item:beef', name: 'Beef Burger', price: 700, available: true, categories: [{ name: 'Burgers' }] },
    { id: 'menu_item:chicken', name: 'Chicken Burger', price: 500, available: true, categories: [{ name: 'Burgers' }] },
    { id: 'menu_item:salad', name: 'Fresh Salad', price: 799, available: true },
  ];
  const bare = ruleInterpret('Burgers', { items });
  const roman = ruleInterpret('Aap k pass kn kn se burger hain?', { items });
  assert.equal(bare.availability.query, 'burger');
  assert.equal(roman.availability.query, 'burger');
  assert.match(formatAvailabilityReply(bare.availability.query, items), /Beef Burger/);
  assert.match(formatAvailabilityReply(roman.availability.query, items), /Chicken Burger/);
});

test('asks which pizza when the guest only says large pizza', () => {
  const interpreted = ruleInterpret('Ek large pizza with extra cheese kar dein.', {
    items: [
      { id: 'menu_item:margherita', name: 'Margherita Cheese', price: 1899, available: true, categories: [{ name: 'Pizza' }] },
      { id: 'menu_item:fajita', name: 'Chicken Fajita', price: 1799, available: true, categories: [{ name: 'Pizza' }] },
      { id: 'menu_item:supreme', name: 'Supreme Pizza', price: 1999, available: true, categories: [{ name: 'Pizza' }] },
    ],
  });
  assert.equal(interpreted.ambiguous > 0, true);
  assert.equal(interpreted.lines.length, 0);
  assert.match(rewriteFromInterpretation(interpreted), /pizza/i);
  assert.doesNotMatch(rewriteFromInterpretation(interpreted), /Margherita/);
});

test('interprets a greeting plus delivery location', () => {
  const interpreted = ruleInterpret('hi, can you deliver at DHA Phase 7', { items: catalog });
  assert.equal(interpreted.delivery.channel, 'delivery');
  assert.match(interpreted.delivery.address, /DHA Phase 7/i);
  assert.equal(rewriteFromInterpretation(interpreted), 'delivery DHA Phase 7');
});

test('keeps a mixed delivery address separate from the dishes and time', () => {
  const interpreted = ruleInterpret(
    'i would like delivery at 44-45 Extension Cavalry Ground Lahore at 10:00 am today and large fajita pizza, one 345ml coke please',
    {
      items: [
        { id: 'menu_item:fajita', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Pizza' }] },
        { id: 'menu_item:drink', name: 'Soft Drink 345ml', price: 100, available: true },
      ],
    },
  );
  assert.equal(interpreted.delivery.address, '44-45 Extension Cavalry Ground Lahore');
  assert.match(interpreted.lines.map((line) => line.name).join(' '), /Soft Drink 345ml/);
  assert.doesNotMatch(interpreted.delivery.address, /fajita|coke|10:00/i);
});

test('uses AI to normalize a mixed delivery and order prompt', async () => {
  const interpreted = await interpretGuestMessage(
    {
      body: 'i would like delivery at 44-45 Extension Cavalry Ground Lahore at 10:00 am today and large fajita pizza, one 345ml coke please',
      items: [
        { id: 'menu_item:fajita-a', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Pizza' }] },
        { id: 'menu_item:fajita-b', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Classic Pizzas' }] },
        { id: 'menu_item:drink', name: 'Soft Drink 345ml', price: 100, available: true },
      ],
    },
    {
      interpretGuestOrder: async () => ({
        intent: 'delivery',
        channel: 'delivery',
        address: '44-45 Extension Cavalry Ground Lahore',
        when: '10:00 am today',
        rewrite: 'delivery 44-45 Extension Cavalry Ground Lahore\n1 Chicken Fajita Large\n1 Soft Drink 345ml',
        lines: [
          { quantity: 1, name: 'Chicken Fajita', size: 'Large' },
          { quantity: 1, name: 'Soft Drink 345ml', size: '' },
        ],
        unsure: false,
      }),
    },
  );
  assert.equal(interpreted.source, 'ai');
  assert.equal(interpreted.delivery.address, '44-45 Extension Cavalry Ground Lahore');
  assert.equal(interpreted.when, '10:00 am today');
  assert.match(rewriteFromInterpretation(interpreted), /^delivery 44-45 Extension Cavalry Ground Lahore\n/);
  assert.match(rewriteFromInterpretation(interpreted), /Chicken Fajita Large/);
  assert.match(rewriteFromInterpretation(interpreted), /Soft Drink 345ml/);
});

test('treats not too spicy as a mild recommendation', () => {
  const interpreted = ruleInterpret('whats good today? something not too spicy', { items: catalog });
  assert.equal(interpreted.filters.spice, 'mild');
  const reply = formatDietaryReply(catalog, interpreted.filters);
  assert.match(reply, /less spicy/);
  assert.doesNotMatch(reply, /match spicy/);
});

test('keeps a later no mayo note as a cart comment', () => {
  const interpreted = ruleInterpret('no mayo', {
    items: [{ id: 'menu_item:chicken', name: 'Chicken Burger', price: 500, available: true }],
    cart: [{ itemId: 'menu_item:chicken', name: 'Chicken Burger', quantity: 1 }],
  });
  assert.equal(interpreted.commentAsk, 'No mayo');
  assert.equal(interpreted.unmatched, 0);
  assert.equal(rewriteFromInterpretation(interpreted), 'no mayo');
});

test('maps a misspelled chicken burger with notes and fries', () => {
  const items = [
    { id: 'menu_item:chicken', name: 'Chicken Burger', price: 500, available: true },
    { id: 'menu_item:beef', name: 'Beef Burger', price: 700, available: true },
    { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true },
    { id: 'menu_item:fries-r', name: 'Fries Regular', price: 180, available: true },
  ];
  const interpreted = ruleInterpret('1 chicken burget, no mayo, extra cheese. oh and fries', { items });
  assert.equal(interpreted.lines[0].name, 'Chicken Burger');
  assert.match(interpreted.lines[0].notes, /no mayo/i);
  assert.match(interpreted.lines[0].notes, /extra cheese/i);
  assert.equal(interpreted.missing.includes('1 chicken burget'), false);
  assert.match(rewriteFromInterpretation(interpreted), /Chicken Burger/);
  assert.match(rewriteFromInterpretation(interpreted), /fries/);
  assert.doesNotMatch(rewriteFromInterpretation(interpreted), /and fries/);
});

test('lists dishes under a budget ask', () => {
  const items = [
    { id: 'menu_item:palak', name: 'palak panner', price: 100, available: true, categories: [{ name: 'Punjabi' }] },
    { id: 'menu_item:burger', name: 'Chicken Burger', price: 500, available: true, categories: [{ name: 'Burgers' }] },
    { id: 'menu_item:beef', name: 'Beef Burger', price: 700, available: true, categories: [{ name: 'Burgers' }] },
    { id: 'menu_item:fajita', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Pizza' }], groups: [{ name: 'Size – Pizza', modifiers: [{ name: 'Small', price: 699 }, { name: 'Large', price: 1999 }] }] },
  ];
  const under = ruleInterpret('do you have anything under 500', { items });
  assert.equal(under.budgetAsk.max, 500);
  assert.equal(under.availability, null);
  assert.match(formatBudgetReply(items, under.budgetAsk), /palak panner — 100/);
  assert.match(formatBudgetReply(items, under.budgetAsk), /Chicken Burger — 500/);
  assert.match(formatBudgetReply(items, under.budgetAsk), /add all/);
  assert.doesNotMatch(formatBudgetReply(items, under.budgetAsk), /Beef Burger|Chicken Fajita/);
  const around = ruleInterpret('how about 700', { items });
  assert.equal(around.budgetAsk.max, 700);
  assert.match(formatBudgetReply(items, around.budgetAsk), /Beef Burger — 700/);
  assert.match(formatBudgetReply(items, around.budgetAsk), /Chicken Fajita Small — 699/);
});

test('treats add-all and similar phrases as a request to add the listed dishes', () => {
  for (const body of [
    'add all',
    'add everything',
    'add them all',
    'add these',
    'all of them',
    'the whole list',
    'both',
    'sab',
    'sab kuch',
    'sab add karo',
    'ye sab daal do',
    'sab ko cart mein daal do',
    'haan sab le lo',
    'سب',
    'سب ایڈ کرو',
    'سب کچھ',
  ]) {
    assert.equal(addAllAskOf(body), true, body);
  }
  assert.equal(addAllAskOf('add a burger'), false);
  assert.equal(addAllAskOf('everything spicy'), false);
  assert.equal(wantsListedAdd('add everything under 200'), true);
  assert.equal(wantsListedAdd('sab under 200'), true);
  assert.equal(ruleInterpret('add all', {}).addAllAsk, true);
  const items = [
    { id: 'menu_item:palak', name: 'palak panner', price: 100, available: true, categories: [{ name: 'Punjabi' }] },
    { id: 'menu_item:cola', name: 'Cola', price: 150, available: true, categories: [{ name: 'Drinks' }] },
  ];
  const listed = listedOptionsFromReply(
    'These dishes fit a budget of 200:\n1. palak panner — 100\n2. Cola — 150\n\nReply with a number, a dish name, or add all.',
    items,
  );
  assert.deepEqual(listed.map((row) => row.name), ['palak panner', 'Cola']);
});

test('keeps modifier dishes out of a less-spicy recommendation', () => {
  const items = [
    { id: 'menu_item:large', name: 'Large', price: 0, available: true, categories: [] },
    { id: 'menu_item:cheese', name: 'Cheese', price: 0, available: true, categories: [] },
    { id: 'menu_item:salad', name: 'Fresh Salad', price: 400, available: true, categories: [{ name: 'Salads' }] },
    { id: 'menu_item:peri', name: 'Peri Peri', price: 0, available: true, categories: [{ name: 'Pizza' }] },
  ];
  const interpreted = ruleInterpret('whats good today? something not too spicy', { items });
  const reply = formatDietaryReply(items, interpreted.filters);
  assert.match(reply, /Fresh Salad/);
  assert.doesNotMatch(reply, /Large|Cheese|Peri Peri/);
});

test('answers a pizza availability and large price ask', () => {
  const items = [
    {
      id: 'menu_item:fajita',
      name: 'Chicken Fajita',
      price: 0,
      available: true,
      categories: [{ name: 'Pizza' }],
      groups: [{
        name: 'Size – Pizza',
        modifiers: [
          { name: 'Large', price: 1999 },
        ],
      }],
    },
  ];
  const interpreted = ruleInterpret('do u have pizza? how much is the large one', { items });
  assert.equal(interpreted.availability.query, 'pizza');
  assert.equal(interpreted.availability.size, 'large');
  assert.equal(interpreted.orderRewrite || '', '');
  assert.match(formatAvailabilityReply(interpreted.availability.query, items, interpreted.availability.size), /Chicken Fajita large — 1999/);
});

test('keeps a mild recommendation and pizza price ask when Kashif misreads them', async () => {
  const spicy = await interpretGuestMessage(
    { body: 'whats good today? something not too spicy', items: catalog },
    {
      interpretGuestOrder: async () => ({
        intent: 'recommend',
        rewrite: 'spicy',
        lines: [{ quantity: 1, name: 'Chicken Tikka', size: '' }],
        unsure: false,
      }),
    },
  );
  assert.equal(spicy.filters.spice, 'mild');
  assert.equal(rewriteFromInterpretation(spicy), 'whats good today? something not too spicy');

  const pizzaItems = [{
    id: 'menu_item:fajita',
    name: 'Chicken Fajita',
    price: 0,
    available: true,
    categories: [{ name: 'Pizza' }],
    groups: [{ name: 'Size – Pizza', modifiers: [{ name: 'Large', price: 1999 }] }],
  }];
  const pizza = await interpretGuestMessage(
    { body: 'do u have pizza? how much is the large one', items: pizzaItems },
    {
      interpretGuestOrder: async () => ({
        intent: 'order',
        rewrite: '1 Chicken Fajita',
        lines: [{ quantity: 1, name: 'Chicken Fajita', size: '' }],
        unsure: false,
      }),
    },
  );
  assert.equal(pizza.availability.query, 'pizza');
  assert.equal(pizza.availability.size, 'large');
});

test('keeps burger notes when Kashif drops them', async () => {
  const items = [
    { id: 'menu_item:chicken', name: 'Chicken Burger', price: 500, available: true },
    { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true },
    { id: 'menu_item:fries-r', name: 'Fries Regular', price: 180, available: true },
  ];
  const interpreted = await interpretGuestMessage(
    { body: '1 chicken burget, no mayo, extra cheese. oh and fries', items },
    {
      interpretGuestOrder: async () => ({
        intent: 'order',
        rewrite: '1 Chicken Burger',
        lines: [{ quantity: 1, name: 'Chicken Burger', size: '' }],
        unsure: false,
      }),
    },
  );
  assert.match(rewriteFromInterpretation(interpreted), /no mayo/i);
  assert.match(rewriteFromInterpretation(interpreted), /extra cheese/i);
  assert.match(rewriteFromInterpretation(interpreted), /fries/);
});

test('filters a savory less-spicy gluten-free recommendation', () => {
  const interpreted = ruleInterpret('can you recommend something savory but less spicy and gluten free?', { items: catalog });
  assert.ok(interpreted.filters);
  assert.deepEqual(interpreted.filters.excludeAllergens, ['gluten']);
  assert.equal(interpreted.filters.spice, 'mild');
  const reply = formatDietaryReply(catalog, interpreted.filters);
  assert.match(reply, /Cresto Salad|Small Water/);
  assert.doesNotMatch(reply, /Zinger Burger|Chicken Tikka/);
});

test('maps a Roman Urdu multi-item order onto menu lines', () => {
  const interpreted = ruleInterpret('Yaar do zinger burgers bhej do, aur saath mein aik large fries bhi.', { items: catalog });
  assert.equal(interpreted.lines.length, 2);
  assert.equal(interpreted.lines[0].name, 'Zinger Burger');
  assert.equal(interpreted.lines[0].quantity, 2);
  assert.equal(interpreted.lines[1].name, 'Fries Large');
  assert.equal(rewriteFromInterpretation(interpreted), '2 Zinger Burger\n1 Fries Large');
});

test('applies a quantity correction after the guest changes their mind', () => {
  const interpreted = ruleInterpret('One Chicken Burger and one Chicken Burger — actually, make it two.', { items: catalog });
  assert.equal(interpreted.correctionQty, 2);
  assert.equal(interpreted.lines.length, 1);
  assert.equal(interpreted.lines[0].quantity, 2);
});

test('treats a dairy-free ask as a dietary recommendation', () => {
  const interpreted = ruleInterpret('Can I order something without dairy?', { items: catalog });
  assert.deepEqual(interpreted.filters.excludeAllergens, ['dairy']);
  const reply = formatDietaryReply(catalog, interpreted.filters);
  assert.doesNotMatch(reply, /Chicken Tikka/);
});

test('does not treat untagged live dishes as allergen-safe', () => {
  const liveLike = [
    { id: 'menu_item:garlic', name: 'Garlic Bread Supreme -6PC', price: 399, available: true, allergens: ['gluten', 'dairy'], allergensTagged: true },
    { id: 'menu_item:soda', name: 'Soft Drink 345ml', price: 100, available: true, allergens: [], allergensTagged: false },
    { id: 'menu_item:wings', name: 'Chicken Wings 4PC', price: 399, available: true, allergens: [], allergensTagged: false },
  ];
  const interpreted = ruleInterpret('Can I order something without dairy?', { items: liveLike });
  const reply = formatDietaryReply(liveLike, interpreted.filters);
  assert.match(reply, /tagged dishes/);
  assert.doesNotMatch(reply, /Soft Drink|Chicken Wings|Garlic Bread/);
});

test('keeps a missing zinger order unresolved instead of adding only fries', () => {
  const liveLike = [
    { id: 'menu_item:chicken-burger', name: 'Chicken Burger', price: 399, available: true },
    { id: 'menu_item:beef-burger', name: 'Beef Burger', price: 449, available: true },
    { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true },
  ];
  const interpreted = ruleInterpret('Yaar do zinger burgers bhej do, aur saath mein aik large fries bhi.', { items: liveLike });
  assert.equal(interpreted.partial, true);
  assert.ok(interpreted.unmatched >= 1);
  assert.match(rewriteFromInterpretation(interpreted), /Fries Large/);
  assert.doesNotMatch(rewriteFromInterpretation(interpreted), /Chicken Burger|Beef Burger/);
});

test('rewrites an ambiguous burger correction so the order flow can ask which burger', () => {
  const liveLike = [
    { id: 'menu_item:chicken-burger', name: 'Chicken Burger', price: 399, available: true },
    { id: 'menu_item:beef-burger', name: 'Beef Burger', price: 449, available: true },
  ];
  const interpreted = ruleInterpret('One burger and one burger — actually, make it two.', { items: liveLike });
  assert.equal(interpreted.correctionQty, 2);
  assert.equal(interpreted.resolved, true);
  assert.equal(rewriteFromInterpretation(interpreted), '2 burger');
});

test('maps an Urdu multi-item message onto English order chunks', () => {
  const interpreted = ruleInterpret('یار 2 زنگر برگر بھیج دو اور 2 فرائیز بھی۔ ساتھ 2 حالف لیٹر کولڈ ڈرنکس', {
    items: [
      { id: 'menu_item:chicken-burger', name: 'Chicken Burger', price: 399, available: true },
      { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true },
      { id: 'menu_item:fries-r', name: 'Fries Regular', price: 150, available: true },
      { id: 'menu_item:drink', name: 'Soft Drink 1.5L', price: 180, available: true },
    ],
  });
  assert.match(interpreted.rewrite, /zinger burger/i);
  assert.match(interpreted.rewrite, /fries/i);
  assert.ok(interpreted.partial || interpreted.ambiguous);
  assert.match(rewriteFromInterpretation(interpreted), /fries/i);
});

test('does not map chicken burger onto other chicken dishes', () => {
  const interpreted = ruleInterpret('2 chicken burgers and 1 fries large', {
    items: [
      { id: 'menu_item:tikka', name: 'Chicken Tikka', price: 699, available: true },
      { id: 'menu_item:fajita', name: 'Chicken Fajita', price: 599, available: true },
      { id: 'menu_item:fries-l', name: 'Fries Large', price: 250, available: true },
      { id: 'menu_item:fries-r', name: 'Fries Regular', price: 150, available: true },
    ],
  });
  assert.equal(interpreted.partial, true);
  assert.ok(interpreted.unmatched >= 1);
  assert.match(rewriteFromInterpretation(interpreted), /Fries Large/);
  assert.doesNotMatch(rewriteFromInterpretation(interpreted), /Chicken Tikka|Chicken Fajita/);
});

test('picks dip sauce, salad, and a 1.5 litre drink from a mixed Urdu order', () => {
  const interpreted = ruleInterpret('2 پالک پنیر، 2 ڈیپ sauce، 1 fresh salad or 1 1۔5 liter drink', {
    items: [
      { id: 'menu_item:dip', name: 'Dip Sauce', price: 50, available: true },
      { id: 'menu_item:salad', name: 'Fresh Salad', price: 799, available: true },
      { id: 'menu_item:drink', name: 'Soft Drink 1.5L', price: 299, available: true },
      { id: 'menu_item:drink-s', name: 'Soft Drink 345ml', price: 100, available: true },
    ],
  });
  assert.equal(interpreted.partial, true);
  assert.match(rewriteFromInterpretation(interpreted), /2 Dip Sauce/);
  assert.match(rewriteFromInterpretation(interpreted), /1 Fresh Salad/);
  assert.match(rewriteFromInterpretation(interpreted), /1 Soft Drink 1.5L/);
  assert.ok(interpreted.missing.some((chunk) => /palak paneer/i.test(chunk)));
});

test('retries Kashif once when the first interpret request fails', async () => {
  let calls = 0;
  const interpreted = await interpretGuestMessage(
    {
      body: 'i would like delivery at 44-45 Extension Cavalry Ground Lahore at 10:00 am today and large fajita pizza, one 345ml coke please',
      items: [
        { id: 'menu_item:fajita-a', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Pizza' }] },
        { id: 'menu_item:fajita-b', name: 'Chicken Fajita', price: 0, available: true, categories: [{ name: 'Classic Pizzas' }] },
        { id: 'menu_item:drink', name: 'Soft Drink 345ml', price: 100, available: true },
      ],
    },
    {
      chatCompletion: async () => {
        calls += 1;
        if (calls === 1) throw new Error('fetch failed');
        return {
          choices: [{
            message: {
              content: JSON.stringify({
                intent: 'delivery',
                channel: 'delivery',
                address: '44-45 Extension Cavalry Ground Lahore',
                when: '10:00 am today',
                rewrite: 'delivery 44-45 Extension Cavalry Ground Lahore\n1 Chicken Fajita Large\n1 Soft Drink 345ml',
                lines: [
                  { quantity: 1, name: 'Chicken Fajita', size: 'Large' },
                  { quantity: 1, name: 'Soft Drink 345ml', size: '' },
                ],
                unsure: false,
              }),
            },
          }],
        };
      },
      recordUse: async () => {},
    },
  );
  assert.equal(calls, 2);
  assert.equal(interpreted.source, 'ai');
  assert.match(rewriteFromInterpretation(interpreted), /Chicken Fajita Large/);
  assert.match(rewriteFromInterpretation(interpreted), /Soft Drink 345ml/);
});

test('keeps a delivery charges question instead of treating it as a delivery order', () => {
  const interpreted = ruleInterpret('hello... delivery charges kya hain aap k', { items: catalog });
  assert.equal(interpreted.chargesAsk, true);
  assert.equal(interpreted.delivery, null);
  assert.equal(rewriteFromInterpretation(interpreted), 'hello... delivery charges kya hain aap k');
});

test('asks Kashif with checkout context and maps a charges question', async () => {
  let seen = null;
  const interpreted = await interpretGuestMessage(
    {
      body: 'ہیلو ڈیلیوری چارجز کیا ہیں آپ کے؟',
      items: catalog,
      cart: [{ quantity: 1, name: 'Zinger Burger' }],
      pending: { kind: 'choose_channel' },
      fulfillment: { orderType: '' },
      checkout: { enableDelivery: true, deliveryCharges: 99, deliveryTime: 45, minimumOrder: 0 },
      messages: [{ direction: 'in', body: 'hello' }],
      hours: 'Open 9am to 11pm.',
    },
    {
      interpretGuestOrder: async (payload) => {
        seen = payload;
        return {
          intent: 'charges',
          rewrite: 'delivery charges',
          channel: '',
          address: '',
          lines: [],
          unsure: false,
        };
      },
    },
  );
  assert.equal(seen.checkout.deliveryCharges, 99);
  assert.equal(seen.hours, 'Open 9am to 11pm.');
  assert.equal(seen.messages[0].body, 'hello');
  assert.equal(interpreted.source, 'ai');
  assert.equal(interpreted.chargesAsk, true);
  assert.equal(interpreted.delivery, null);
});

test('splits a Roman Urdu two-dish home delivery order', () => {
  const items = [
    { id: 'menu_item:palak', name: 'palak panner', price: 100, available: true },
    { id: 'menu_item:dip', name: 'Dip Sauce', price: 50, available: true },
  ];
  const interpreted = ruleInterpret(
    'Assalam o alaikum, do plate palak panner aur aik dip sauce, ghar pe delivery',
    { items },
  );
  assert.equal(interpreted.delivery.channel, 'delivery');
  assert.equal(interpreted.delivery.address, '');
  assert.equal(interpreted.lines.find((line) => line.name === 'palak panner').quantity, 2);
  assert.equal(interpreted.lines.find((line) => line.name === 'Dip Sauce').quantity, 1);
  assert.match(rewriteFromInterpretation(interpreted), /2 palak panner/);
  assert.match(rewriteFromInterpretation(interpreted), /1 Dip Sauce/);
});

test('lists missing biryani and raita without the greeting', () => {
  const interpreted = ruleInterpret(
    'Assalam o alaikum, do plate biryani aur aik raita, ghar pe delivery',
    { items: catalog },
  );
  assert.equal(interpreted.resolved, false);
  assert.ok(interpreted.missing.some((chunk) => /biryani/i.test(chunk)));
  assert.ok(interpreted.missing.some((chunk) => /raita/i.test(chunk)));
  assert.equal(interpreted.missing.some((chunk) => /assalam/i.test(chunk)), false);
});

test('treats Hello. and Clear as greeting and cancel', () => {
  assert.equal(ruleInterpret('Hello.', { items: catalog }).rewrite, 'hello');
  assert.equal(ruleInterpret('Clear', { items: catalog }).command, 'CANCEL');
});

test('uses AI only after the rules cannot resolve the message', async () => {
  let asked = false;
  const interpreted = await interpretGuestMessage(
    { body: 'the usual from last Friday please', items: catalog },
    {
      interpretGuestOrder: async () => {
        asked = true;
        return { rewrite: 'Chicken Tikka', intent: 'order', lines: [{ quantity: 1, name: 'Chicken Tikka', size: '' }], unsure: false };
      },
    },
  );
  assert.equal(asked, true);
  assert.equal(interpreted.lines[0].name, 'Chicken Tikka');
});
