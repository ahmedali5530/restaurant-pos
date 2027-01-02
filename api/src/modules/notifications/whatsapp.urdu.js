'use strict';

/**
 * Map Urdu WhatsApp text onto the English commands the order matcher
 * already understands, and turn those English replies back into Urdu.
 */

const URDU_CHAR = /[\u0600-\u06FF]/;

const EXACT = new Map([
  ['ہیلو', 'hello'],
  ['ہائے', 'hello'],
  ['سلام', 'hello'],
  ['السلام علیکم', 'hello'],
  ['وعلیکم السلام', 'hello'],
  ['آداب', 'hello'],
  ['مینو', 'MENU'],
  ['مینیو', 'MENU'],
  ['مینو دے دیں', 'MENU'],
  ['مینو دے دو', 'MENU'],
  ['مینو بھیجیں', 'MENU'],
  ['مینو بھیجو', 'MENU'],
  ['مینو دکھاؤ', 'MENU'],
  ['مینو دکھا دیں', 'MENU'],
  ['مینو چاہیے', 'MENU'],
  ['ہیلپ', 'HELP'],
  ['ہیلپ چاہیے', 'HELP'],
  ['مدد', 'HELP'],
  ['مدد چاہیے', 'HELP'],
  ['اوقات', 'HOURS'],
  ['ٹائمنگ', 'HOURS'],
  ['ٹائمنگز', 'HOURS'],
  ['کب کھلتے ہو', 'HOURS'],
  ['کب کھلتے ہیں', 'HOURS'],
  ['کارٹ', 'CART'],
  ['میرا کارٹ', 'CART'],
  ['کنفرم', 'CONFIRM'],
  ['آرڈر کنفرم', 'CONFIRM'],
  ['آرڈر کر دو', 'CONFIRM'],
  ['آرڈر کر دیں', 'CONFIRM'],
  ['کینسل', 'CANCEL'],
  ['منسوخ', 'CANCEL'],
  ['ریپیٹ', 'REPEAT'],
  ['وہی آرڈر', 'REPEAT'],
  ['پچھلا آرڈر', 'REPEAT'],
  ['پوائنٹس', 'POINTS'],
  ['ریزرو', 'RESERVE'],
  ['ٹیبل', 'RESERVE'],
  ['ہاں', 'YES'],
  ['جی', 'YES'],
  ['جی ہاں', 'YES'],
  ['ٹھیک', 'YES'],
  ['ٹھیک ہے', 'YES'],
  ['بالکل', 'YES'],
  ['اوکے', 'YES'],
  ['اچھا', 'YES'],
  ['نہیں', 'NO'],
  ['نہ', 'NO'],
  ['نا', 'NO'],
  ['نہی', 'NO'],
  ['ڈیلیوری', 'DELIVERY'],
  ['ڈلیوری', 'DELIVERY'],
  ['ڈیلیوری چاہیے', 'DELIVERY'],
  ['ڈیلیوری چاہئے', 'DELIVERY'],
  ['ٹیک اوے', 'TAKEAWAY'],
  ['ٹیکاوے', 'TAKEAWAY'],
  ['پک اپ', 'TAKEAWAY'],
  ['بیسٹ سیلرز', 'BEST SELLERS'],
  ['مشہور ڈشز', 'BEST SELLERS'],
  ['کیا مشہور ہے', 'BEST SELLERS'],
]);

const FILLER = [
  'براہ کرم', 'پلیز', 'بھائی', 'جی', 'ذرا', 'ذرا سا', 'کیا', 'ہے', 'ہیں', 'ہو',
  'ہو جائے گی', 'ہو جائے گا', 'ہو جائے', 'چاہیے', 'چاہئے', 'چاہئے؟', 'دے دیں',
  'دے دو', 'بھیجیں', 'بھیجو', 'بتائیں', 'بتاؤ', 'مجھے', 'ہمیں', 'میں', 'سے',
  'کو', 'کا', 'کی', 'کے', 'اور', 'یا', 'تو', 'پر', 'پہ', 'والا', 'والی',
  'کر دو', 'کر دیں', 'کرنا', 'کرنی', 'ہال', 'چال', 'حال',
];

const REPLY_PAIRS = [
  ['type HELP MENU HOURS or ORDER to start process', 'مینو، اوقات، مدد، یا ڈش کا نام لکھیں۔'],
  ['Reply MENU, BEST SELLERS, HOURS, HELP, REPEAT, POINTS, RESERVE, or a dish name', 'مینو، بیسٹ سیلرز، اوقات، مدد، ریپیٹ، یا ڈش کا نام لکھیں۔'],
  ['Reply MENU for the catalog, BEST SELLERS for popular dishes, a dish name to order, CART to review, REPEAT for your last order, POINTS for your loyalty balance, RESERVE to request a table, or HOURS for opening times.', 'مینو کے لیے مینو لکھیں، مشہور ڈشز کے لیے بیسٹ سیلرز، آرڈر کے لیے ڈش کا نام، کارٹ دیکھنے کے لیے کارٹ، پچھلا آرڈر دہرانے کے لیے ریپیٹ، یا اوقات کے لیے اوقات لکھیں۔'],
  ['Reply MENU, HOURS, HELP, or a dish name after you choose.', 'انتخاب کے بعد مینو، اوقات، مدد، یا ڈش کا نام لکھیں۔'],
  ['Reply with a dish and size, for example small Chicken Fajita. Reply CART to review, REMOVE 1 to drop a line, REPEAT for your last order, CONFIRM to place it, or CANCEL to clear it.', 'ڈش اور سائز لکھیں، مثلاً small Chicken Fajita۔ کارٹ کے لیے کارٹ، لائن ہٹانے کے لیے REMOVE 1، پچھلا آرڈر کے لیے ریپیٹ، آرڈر بھیجنے کے لیے کنفرم، یا خالی کرنے کے لیے کینسل لکھیں۔'],
  ['Reply CONFIRM to place the order, REMOVE 1 to drop a line, or CANCEL to clear it.', 'آرڈر بھیجنے کے لیے کنفرم، لائن ہٹانے کے لیے REMOVE 1، یا خالی کرنے کے لیے کینسل لکھیں۔'],
  ['Reply with a dish name to order.', 'آرڈر کے لیے ڈش کا نام لکھیں۔'],
  ['Reply with a number, a dish name, or add all.', 'نمبر، ڈش کا نام، یا سب ایڈ لکھیں۔'],
  ['Ask for a budget, category, or recommendation first, then reply add all.', 'پہلے بجٹ، قسم، یا سفارش پوچھیں، پھر سب ایڈ لکھیں۔'],
  ['Reply with a dish name to start.', 'شروع کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['Reply with a dish name to add an item.', 'آئٹم شامل کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['Reply with a dish name to start again.', 'دوبارہ شروع کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['Reply with a dish name when you are ready.', 'جب تیار ہوں تو ڈش کا نام لکھیں۔'],
  ['Please reply with a dish name.', 'براہ کرم ڈش کا نام لکھیں۔'],
  ['Is this Delivery or Takeaway?', 'کیا یہ ڈیلیوری ہے یا ٹیک اوے؟'],
  ['Please reply Delivery or Takeaway.', 'براہ کرم ڈیلیوری یا ٹیک اوے لکھیں۔'],
  ['Send the delivery address, share your WhatsApp location, or paste a Google or Apple Maps link.', 'ڈیلیوری کا پتہ بھیجیں، واٹس ایپ لوکیشن شیئر کریں، یا گوگل یا ایپل میپس لنک پیسٹ کریں۔'],
  ['That address is outside our delivery area. Reply Takeaway, or send another address, location, or Maps link.', 'یہ پتہ ہمارے ڈیلیوری علاقے سے باہر ہے۔ ٹیک اوے لکھیں، یا دوسرا پتہ، لوکیشن، یا میپس لنک بھیجیں۔'],
  ['I could not read a drop from that Maps link. Share your WhatsApp location pin, or paste a Maps link that opens the place.', 'اس میپس لنک سے جگہ نہیں مل سکی۔ واٹس ایپ لوکیشن پن شیئر کریں، یا ایسا میپس لنک بھیجیں جو جگہ کھولے۔'],
  ['I could not place that address on the map. Share your WhatsApp location or paste a Google or Apple Maps link.', 'یہ پتہ نقشے پر نہیں مل سکا۔ واٹس ایپ لوکیشن شیئر کریں یا گوگل یا ایپل میپس لنک بھیجیں۔'],
  ['WhatsApp orders are prepared as soon as possible. I cannot schedule ', 'واٹس ایپ آرڈر فوراً تیار ہوتے ہیں۔ یہ وقت طے نہیں کر سکتا: '],
  ['The menu is empty right now.', 'اس وقت مینو خالی ہے۔'],
  ['Hours are not listed yet. Reply HELP for more.', 'اوقات ابھی درج نہیں ہیں۔ مزید کے لیے مدد لکھیں۔'],
  ['Your cart is empty. Reply with a dish name to add an item.', 'آپ کا کارٹ خالی ہے۔ آئٹم شامل کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['Cart cleared. Reply with a dish name to start again.', 'کارٹ خالی کر دیا گیا۔ دوبارہ شروع کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['I do not have a previous order for you yet. Reply with a dish name to start.', 'آپ کا پچھلا آرڈر موجود نہیں۔ شروع کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['Okay. Reply with a dish name when you are ready.', 'ٹھیک ہے۔ جب تیار ہوں تو ڈش کا نام لکھیں۔'],
  ['I could not find that line.', 'وہ لائن نہیں ملی۔'],
  ['What name should we put on the order?', 'آرڈر پر کون سا نام لکھیں؟'],
  ['Please send the name for the order.', 'براہ کرم آرڈر کے لیے نام بھیجیں۔'],
  ['Which dish should I add?', 'کون سی ڈش شامل کروں؟'],
  ['Reply with the number.', 'نمبر لکھیں۔'],
  ['Reply YES or send a new address, location, or Maps link.', 'ہاں لکھیں، یا نیا پتہ، لوکیشن، یا میپس لنک بھیجیں۔'],
  ['Reply YES to add it to the cart or NO to skip.', 'کارٹ میں شامل کرنے کے لیے ہاں لکھیں، چھوڑنے کے لیے نہیں۔'],
  ['Reply YES or NO.', 'ہاں یا نہیں لکھیں۔'],
  ['I could not hear that voice note. Please type your order, or reply MENU.', 'وہ وائس نوٹ سمجھ نہیں آیا۔ آرڈر لکھیں، یا مینو لکھیں۔'],
  ['I could not map that whole order onto the menu. Reply with a dish name, or MENU to see the catalog.', 'وہ پورا آرڈر مینو سے نہیں مل سکا۔ ڈش کا نام لکھیں، یا مینو لکھیں۔'],
  ['I could not find these on the menu:', 'یہ چیزیں مینو پر نہیں ملیں:'],
  ['I do not have a live delivery ETA. Reply HELP if you need the restaurant.', 'ابھی ڈیلیوری کا وقت نہیں بتا سکتا۔ ریستوران کے لیے مدد لکھیں۔'],
  ['These deals are on the menu:', 'مینو پر یہ ڈیلز ہیں:'],
  ['I do not have allergen tags on the menu yet, so I cannot confirm a safe dish. Reply MENU, or ask staff before ordering.', 'مینو پر ابھی الرجی ٹیگ نہیں ہیں، اس لیے محفوظ ڈش کی تصدیق نہیں ہو سکتی۔ مینو لکھیں، یا آرڈر سے پہلے عملے سے پوچھیں۔'],
  ['I can only confirm allergen safety for tagged dishes, and none of those match. Most of the menu is not tagged yet. Reply MENU, or ask staff before ordering.', 'الرجی کی تصدیق صرف ٹیگ والی ڈشز پر ہو سکتی ہے، اور ان میں سے کوئی نہیں ملی۔ زیادہ تر مینو ابھی ٹیگ نہیں ہے۔ مینو لکھیں، یا عملے سے پوچھیں۔'],
  ['Only dishes with allergen tags are listed. Untagged dishes are left out. Reply with a dish name to order.', 'صرف الرجی ٹیگ والی ڈشز لکھی گئی ہیں۔ بغیر ٹیگ والی ڈشز شامل نہیں۔ آرڈر کے لیے ڈش کا نام لکھیں۔'],
  ['Only dishes with allergen tags are listed. Untagged dishes are left out. Reply with a number, a dish name, or add all.', 'صرف الرجی ٹیگ والی ڈشز لکھی گئی ہیں۔ بغیر ٹیگ والی ڈشز شامل نہیں۔ نمبر، ڈش کا نام، یا سب ایڈ لکھیں۔'],
  ['These dishes match ', 'یہ ڈشز مماثل ہیں: '],
  ['These dishes fit a budget of ', 'اس بجٹ میں یہ ڈشز ہیں: '],
  ['Noted on ', 'نوٹ کر لیا '],
  ['Add a dish first, then send a comment such as no mayo or extra cheese.', 'پہلے ڈش شامل کریں، پھر نوٹ لکھیں جیسے بغیر مایونیز یا ایکسٹرا چیز۔'],
  ['I could not find a dish for a budget of ', 'اس بجٹ میں ڈش نہیں ملی: '],
  ['These dishes may work:', 'یہ ڈشز چل سکتی ہیں:'],
  ['Sorry, I could not finish that just now. Reply CART to review, CONFIRM to try again, or HELP.', 'ابھی یہ مکمل نہیں ہو سکا۔ کارٹ دیکھنے کے لیے کارٹ، دوبارہ کوشش کے لیے کنفرم، یا مدد لکھیں۔'],
  ['Thanks for messaging us.', 'پیغام کا شکریہ۔'],
  ['Takeaway it is. Reply with a dish name to start.', 'ٹیک اوے طے ہو گیا۔ شروع کرنے کے لیے ڈش کا نام لکھیں۔'],
  ['No problem.', 'کوئی بات نہیں۔'],
  ['Best sellers:', 'مشہور ڈشز:'],
  ['Welcome back,', 'خوش آمدید،'],
  ['Last time you ordered', 'پچھلی بار آپ نے آرڈر کیا تھا'],
  ['Reply REPEAT to order the same again.', 'وہی آرڈر دہرانے کے لیے ریپیٹ لکھیں۔'],
  ['You have', 'آپ کے'],
  [' points.', ' پوائنٹس ہیں۔'],
  ['Deliver to ', 'کیا اس پتے پر بھیجیں: '],
  ['Delivery to ', 'ڈیلیوری: '],
  ['Added ', 'شامل کیا: '],
  ['Removed ', 'ہٹا دیا: '],
  [' needs a size: ', ' کے لیے سائز چاہیے: '],
  [' needs ', ' کے لیے چاہیے '],
  ['Make it ', 'کیا اسے '],
  [' more?', ' زیادہ میں کر دیں؟'],
  ['You often order ', 'آپ اکثر آرڈر کرتے ہیں: '],
  ['Add it this time for ', 'اس بار شامل کریں، قیمت '],
  ['Add ', 'شامل کریں: '],
  [' for ', ' قیمت '],
  ['Repeat this order?', 'کیا یہی آرڈر دہرائیں؟'],
  ['Your cart is empty.', 'آپ کا کارٹ خالی ہے۔'],
  ['Cart\n', 'کارٹ\n'],
  ['Total — ', 'کل — '],
  ['We do not have ', 'ہمارے پاس نہیں ہے: '],
  ['Yes, these are on the menu:', 'جی ہاں، یہ مینو پر ہیں:'],
  ['How will you pay?', 'آپ کیسے ادائیگی کریں گے؟'],
  ['Reply with the number or the payment name.', 'نمبر یا ادائیگی کا نام لکھیں۔'],
  ['Menu prices are without tax. Tax is added after you choose a payment type.', 'مینو کی قیمتیں ٹیکس کے بغیر ہیں۔ ٹیکس ادائیگی کا طریقہ چننے کے بعد لگے گا۔'],
  ['Some menu prices include tax and some are without tax. Tax on prices without tax depends on the payment type.', 'کچھ قیمتوں میں ٹیکس شامل ہے اور کچھ میں نہیں۔ بغیر ٹیکس والی قیمتوں پر ٹیکس ادائیگی کے طریقے پر منحصر ہے۔'],
  ['Menu prices include tax.', 'مینو کی قیمتوں میں ٹیکس شامل ہے۔'],
  ['Delivery usually takes ', 'ڈیلیوری میں عام طور پر لگتے ہیں '],
  [' minutes.', ' منٹ۔'],
  ['The minimum delivery order is ', 'ڈیلیوری کا کم از کم آرڈر ہے '],
  ['I could not find these on the menu: ', 'یہ مینو پر نہیں ملا: '],
  ['Delivery is available.', 'ڈیلیوری دستیاب ہے۔'],
  ['Delivery charges are ', 'ڈیلیوری چارجز ہیں '],
  ['Delivery is free.', 'ڈیلیوری مفت ہے۔'],
  ['There is no minimum delivery order.', 'ڈیلیوری کا کوئی کم از کم آرڈر نہیں ہے۔'],
  ['Delivery is closed right now.', 'ڈیلیوری اس وقت بند ہے۔'],
  ['Takeaway is available. Reply Takeaway to order for pickup.', 'ٹیک اوے دستیاب ہے۔ پک اپ کے لیے ٹیک اوے لکھیں۔'],
  ['Delivery is turned off right now. Reply Takeaway to order for pickup.', 'ڈیلیوری ابھی بند ہے۔ پک اپ کے لیے ٹیک اوے لکھیں۔'],
  ['Menu\n', 'مینو\n'],
  ['Other\n', 'دیگر\n'],
];

function hasUrduScript(value) {
  return URDU_CHAR.test(String(value || ''));
}

function cleanUrdu(value) {
  return String(value || '')
    .replace(/^\[voice\]\s*/i, '')
    .replace(/[؟۔،!,?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripFillers(value) {
  let text = ` ${cleanUrdu(value)} `;
  const ordered = [...FILLER].sort((left, right) => right.length - left.length);
  for (const word of ordered) {
    text = text.replaceAll(` ${word} `, ' ');
  }
  return text.replace(/\s+/g, ' ').trim();
}

function leftoverAddress(value) {
  const latin = String(value || '').match(/[A-Za-z0-9][A-Za-z0-9 .,'-]*/g);
  return latin ? latin.join(' ').replace(/\s+/g, ' ').trim() : '';
}

const URDU_ORDER_WORDS = [
  ['حالف لیٹر', 'half litre'],
  ['ہاف لیٹر', 'half litre'],
  ['ڈیڑھ لیٹر', '1.5 litre'],
  ['ڈیڑھ لیٹر', '1.5 litre'],
  ['کولڈ ڈرنکس', 'cold drinks'],
  ['کولڈ ڈرنک', 'cold drink'],
  ['سافٹ ڈرنکس', 'soft drinks'],
  ['سافٹ ڈرنک', 'soft drink'],
  ['ڈیپ ساس', 'dip sauce'],
  ['ڈیپ sauce', 'dip sauce'],
  ['ڈپ ساس', 'dip sauce'],
  ['پالک پنیر', 'palak paneer'],
  ['فریش سلاد', 'fresh salad'],
  ['چکن تکہ', 'chicken tikka'],
  ['چکن تکا', 'chicken tikka'],
  ['چکن رول', 'chicken roll'],
  ['چکن پاستا', 'chicken pasta'],
  ['چکن پیزا', 'chicken pizza'],
  ['ایکسٹرا چیز', 'extra cheese'],
  ['بھیج دو', ' '],
  ['بھیج دیں', ' '],
  ['کر دیں', ' '],
  ['کر دو', ' '],
  ['کر dein', ' '],
  ['فرائیز', 'fries'],
  ['فرائز', 'fries'],
  ['فرائس', 'fries'],
  ['زنگر', 'zinger'],
  ['برگرز', 'burgers'],
  ['برگر', 'burger'],
  ['پیزا', 'pizza'],
  ['پاستا', 'pasta'],
  ['سلاد', 'salad'],
  ['ڈرنکس', 'drinks'],
  ['ڈرنک', 'drink'],
  ['لیٹر', 'litre'],
  ['لارج', 'large'],
  ['ریگولر', 'regular'],
  ['چکن', 'chicken'],
  ['پنیر', 'paneer'],
  ['پالک', 'palak'],
  ['ڈیپ', 'dip'],
  ['ساس', 'sauce'],
  ['ساتھ', ' and '],
  ['اور', ' and '],
  ['یا', ' or '],
  ['یار', ' '],
  ['بھائی', ' '],
  ['مجھے', ' '],
  ['میرے لیے', ' '],
  ['مل سکتا ہے', ' '],
  ['مل سکتی ہے', ' '],
  ['مل سکتے ہیں', ' '],
  ['ہیلو', ' '],
  ['سلام', ' '],
  ['کیا', ' '],
  ['بھی', ' '],
  ['ایک', '1'],
  ['دو', '2'],
  ['تین', '3'],
  ['چار', '4'],
  ['پانچ', '5'],
];

function rewriteUrduOrder(body) {
  const original = String(body || '').trim();
  if (!original || !hasUrduScript(original)) return original;
  let text = original
    .replace(/^\[voice\]\s*/i, '')
    .replace(/(\d)[۔.](\d)/g, '$1.$2')
    .replace(/[،,]/g, ' , ')
    .replace(/[؟?]+/g, ' ');
  text = ` ${text} `;
  const ordered = [...URDU_ORDER_WORDS].sort((left, right) => right[0].length - left[0].length);
  for (const [urdu, english] of ordered) {
    const escaped = urdu.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'gu'), ` ${english} `);
  }
  return text.replace(/[۔]+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '').replace(/\s+/g, ' ').trim();
}

function rewriteUrduMessage(body) {
  const original = String(body || '').trim();
  if (!original || !hasUrduScript(original)) return original.replace(/^\[voice\]\s*/i, '').trim() || original;

  const text = cleanUrdu(original);
  if (EXACT.has(text)) return EXACT.get(text);

  const stripped = stripFillers(text);
  if (EXACT.has(stripped)) return EXACT.get(stripped);
  const { addAllAskOf } = require('./whatsapp.interpret');
  if (addAllAskOf(original) || addAllAskOf(text) || addAllAskOf(stripped)) return 'add all';

  if (/ٹیک اوے|ٹیکاوے|پک اپ|\btakeaway\b|\bpickup\b/i.test(text)) return 'TAKEAWAY';
  if (/چارجز|چارج|فیس|کرایہ|کم از کم|کتنی دیر|کب تک/.test(text) && /ڈیلیوری|ڈلیوری|\bdelivery\b/i.test(text)) {
    return original.replace(/^\[voice\]\s*/i, '').trim();
  }
  if (/ڈیلیوری|ڈلیوری|\bdelivery\b/i.test(text)) {
    const address = leftoverAddress(text.replace(/\b(hello|menu|share|delivery)\b/gi, ' '));
    if (address) return `delivery ${address}`;
    return /مینو|مینیو|\bmenu\b/i.test(text) ? 'DELIVERY\nMENU' : 'DELIVERY';
  }
  if (/مینو|مینیو|\bmenu\b/i.test(text)) return 'MENU';
  if (/ہیلپ|مدد/.test(text) && text.length <= 24) return 'HELP';
  if (/اوقات|ٹائمنگ/.test(text)) return 'HOURS';
  if (/بیسٹ سیلر|مشہور/.test(text)) return 'BEST SELLERS';
  if (/^(ہاں|جی ہاں|جی|ٹھیک ہے|بالکل|اوکے|اچھا)$/.test(stripped)) return 'YES';
  if (/^(نہیں|نہ|نا|نہی)$/.test(stripped)) return 'NO';
  if (/کنفرم/.test(text)) return 'CONFIRM';
  if (/کینسل|منسوخ/.test(text)) return 'CANCEL';
  if (/^(سب|سب کچھ|ساری|سارے|سب کو)(\s+(ایڈ کرو|ایڈ کر دو|ڈال دو|دے دو|لے لو|کارٹ میں ڈال دو|کارٹ میں ایڈ کرو))?$/.test(stripped)) return 'add all';
  if (/کارٹ/.test(text)) return 'CART';
  if (/ریپیٹ|پچھلا آرڈر|وہی آرڈر/.test(text)) return 'REPEAT';

  if (/ہیلو|سلام|السلام/.test(text) && stripped.length <= 24) return 'hello';
  return original.replace(/^\[voice\]\s*/i, '').trim();
}

function localizeReply(text, language = 'en') {
  const source = String(text || '');
  if (language !== 'ur' || !source) return source;
  let next = source;
  for (const [english, urdu] of REPLY_PAIRS) {
    if (next.includes(english)) next = next.split(english).join(urdu);
  }
  return next;
}

function replyLanguageOf(body) {
  return hasUrduScript(body) ? 'ur' : 'en';
}

function wantsMenu(body) {
  return /مینو|مینیو|\bmenu\b/i.test(String(body || ''));
}

module.exports = {
  hasUrduScript,
  rewriteUrduMessage,
  rewriteUrduOrder,
  localizeReply,
  replyLanguageOf,
  wantsMenu,
};
