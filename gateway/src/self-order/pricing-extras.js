'use strict';

/**
 * Auto discounts + coupons for QR self-order pricing.
 * Mirrors subsets of:
 * - src/lib/discount-engine/eligibility.ts / calculator.ts / resolver.ts
 * - src/components/orders/order.payment.tsx applyCoupon
 */

const { round2 } = require('./pricing');

const idOf = (value) => {
  if (value == null) return '';
  if (typeof value === 'object' && value.id != null) return idOf(value.id);
  const raw = String(value);
  const idx = raw.indexOf(':');
  return idx >= 0 ? raw.slice(idx + 1) : raw;
};

const fullId = (table, value) => {
  const raw = String(value || '');
  if (!raw) return null;
  if (raw.includes(':')) return raw;
  return `${table}:${raw}`;
};

function parseTimeToMinutes(time) {
  if (!time) return undefined;
  if (typeof time === 'string') {
    const [hh, mm] = time.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return undefined;
    return hh * 60 + mm;
  }
  if (time instanceof Date && !Number.isNaN(time.getTime())) {
    return time.getHours() * 60 + time.getMinutes();
  }
  return undefined;
}

/**
 * Schedule dates are saved as `YYYY-MM-DD` calendar days. `new Date('2026-06-15')`
 * reads that as UTC midnight, which is the previous evening west of UTC, so parse
 * it as a local date instead. Other values (full timestamps) keep `new Date`.
 */
function parseScheduleDate(value) {
  const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(value);
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Weekday, month and minute of the day of `now` on the restaurant clock
 * (`settings.timezone`). The gateway container runs in UTC by default, so the
 * local getters would read the wrong hour, and near midnight the wrong day.
 */
function clockAt(now, timezone) {
  if (!timezone) {
    return { day: now.getDay(), month: now.getMonth() + 1, minutes: now.getHours() * 60 + now.getMinutes() };
  }
  const parts = {};
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
    month: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  for (const part of format.formatToParts(now)) parts[part.type] = part.value;
  return {
    day: WEEKDAYS.indexOf(parts.weekday),
    month: Number(parts.month),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function isScheduleActive(schedule, now, timezone) {
  const { day, month, minutes } = clockAt(now, timezone);

  if (schedule.days_of_week?.length && !schedule.days_of_week.includes(day)) return false;
  if (schedule.months?.length && !schedule.months.includes(month)) return false;
  if (schedule.start_date) {
    const start = parseScheduleDate(schedule.start_date);
    start.setHours(0, 0, 0, 0);
    if (now < start) return false;
  }
  if (schedule.end_date) {
    const end = parseScheduleDate(schedule.end_date);
    end.setHours(23, 59, 59, 999);
    if (now > end) return false;
  }

  const startMin = parseTimeToMinutes(schedule.start_time);
  const endMin = parseTimeToMinutes(schedule.end_time);
  if (startMin !== undefined && endMin !== undefined) {
    if (startMin <= endMin) {
      if (minutes < startMin || minutes > endMin) return false;
    } else if (minutes < startMin && minutes > endMin) {
      return false;
    }
  } else {
    if (startMin !== undefined && minutes < startMin) return false;
    if (endMin !== undefined && minutes > endMin) return false;
  }
  return true;
}

function isDiscountScheduleActive(discount, now, timezone) {
  const schedules = discount.schedules || [];
  if (!schedules.length) return true;
  return schedules.some((s) => isScheduleActive(s, now, timezone));
}

function matchesPaymentType(discount, paymentTypeId) {
  const ids = discount.targets?.payment_type_ids;
  if (!ids?.length) return true;
  if (!paymentTypeId) return false;
  const want = idOf(paymentTypeId);
  return ids.some((id) => idOf(id) === want);
}

function matchesOrderType(discount, orderTypeId) {
  const schedules = discount.schedules || [];
  const orderTypeIds = schedules.flatMap((s) => s.order_type_ids || []);
  if (!orderTypeIds.length) return true;
  if (!orderTypeId) return false;
  const want = idOf(orderTypeId);
  return orderTypeIds.some((id) => idOf(id) === want);
}

function matchesFloor(discount, floorId) {
  const floors = discount.applicable_floors || discount.targets?.floor_ids || [];
  if (!floors.length) return true;
  if (!floorId) return false;
  const want = idOf(floorId);
  return floors.some((f) => idOf(f) === want);
}

function matchesMinOrder(discount, itemsTotal) {
  if (discount.min_order_amount == null) return true;
  return itemsTotal >= Number(discount.min_order_amount);
}

function isEligibleForAuto(discount, ctx) {
  if (discount.deleted_at) return false;
  if (discount.is_active === false) return false;
  const mode = discount.application_mode || 'manual';
  if (mode !== 'automatic' && mode !== 'both') return false;
  if (!isDiscountScheduleActive(discount, ctx.now, ctx.timezone)) return false;
  if (!matchesPaymentType(discount, ctx.paymentTypeId)) return false;
  if (!matchesOrderType(discount, ctx.orderTypeId)) return false;
  if (!matchesFloor(discount, ctx.floorId)) return false;
  if (!matchesMinOrder(discount, ctx.itemsTotal)) return false;
  // Customer-scoped rules need a linked customer; skip without one.
  if (discount.scope === 'customer') return false;
  if (discount.targets?.customer_ids?.length || discount.targets?.customer_tags?.length) return false;
  return true;
}

function getValueType(discount) {
  const vt = String(discount.value_type || discount.type || 'percent').toLowerCase();
  if (vt === 'fixed' || vt === 'fixed_amount') return 'fixed_amount';
  if (vt === 'fixed_price') return 'fixed_price';
  return 'percent';
}

function getPrimaryValue(discount) {
  if (discount.value != null) return Number(discount.value);
  if (discount.max_rate != null) return Number(discount.max_rate);
  if (discount.min_rate != null) return Number(discount.min_rate);
  return 0;
}

function lineMatchesTargets(line, discount) {
  const targets = discount.targets;
  if (!targets) return true;
  const scope = discount.scope || 'cart';
  if (scope === 'item' && targets.item_ids?.length) {
    const dishId = idOf(line.dishId);
    return targets.item_ids.some((id) => idOf(id) === dishId);
  }
  if (scope === 'category' && targets.category_ids?.length) {
    const catId = idOf(line.categoryId);
    return !!catId && targets.category_ids.some((id) => idOf(id) === catId);
  }
  return true;
}

function scopedBase(lines, discount) {
  const scope = discount.scope || 'cart';
  if (scope === 'cart' || scope === 'customer' || scope === 'floor') {
    return {
      base: round2(lines.reduce((s, l) => s + Number(l.lineNet || 0), 0)),
      lines,
    };
  }
  const matched = lines.filter((l) => lineMatchesTargets(l, discount));
  return {
    base: round2(matched.reduce((s, l) => s + Number(l.lineNet || 0), 0)),
    lines: matched,
  };
}

function computeDiscountAmount(discount, baseAmount) {
  if (!(baseAmount > 0)) return { appliedAmount: 0, appliedRate: undefined };
  const valueType = getValueType(discount);
  let appliedAmount = 0;
  let appliedRate;

  if (valueType === 'percent') {
    const rate = getPrimaryValue(discount);
    appliedRate = rate;
    appliedAmount = (baseAmount * rate) / 100;
  } else if (valueType === 'fixed_amount') {
    appliedAmount = getPrimaryValue(discount);
    appliedRate = appliedAmount;
  } else if (valueType === 'fixed_price') {
    appliedAmount = Math.max(0, baseAmount - getPrimaryValue(discount));
  }

  if (discount.max_cap != null) appliedAmount = Math.min(appliedAmount, Number(discount.max_cap));
  appliedAmount = round2(Math.min(Math.max(0, appliedAmount), baseAmount));
  return { appliedAmount, appliedRate };
}

/**
 * Apply automatic discounts. Supports stacking modes loosely:
 * - exclusive / prevent / highest_wins → keep the single highest amount
 * - otherwise stack all eligible (allow / priority)
 */
function applyAutoDiscounts(rules, ctx) {
  const candidates = [];
  for (const rule of rules || []) {
    if (!isEligibleForAuto(rule, ctx)) continue;
    // Skip buy-x-get-y in QR for now (needs line pairing UI/logic).
    if (rule.conditions?.buy_quantity || String(rule.category || '') === 'buy_x_get_y') continue;
    const { base, lines } = scopedBase(ctx.lines, rule);
    const { appliedAmount, appliedRate } = computeDiscountAmount(rule, base);
    if (!(appliedAmount > 0)) continue;
    candidates.push({
      discountId: fullId('discount', rule.id) || String(rule.id),
      name: String(rule.name || 'Discount'),
      scope: rule.scope || 'cart',
      valueType: getValueType(rule),
      appliedAmount,
      appliedRate,
      stackingMode: String(rule.stacking_mode || (rule.exclusive || rule.stackable === false ? 'prevent' : 'allow')),
      exclusive: !!rule.exclusive || rule.stackable === false,
      stackableWithCoupon: rule.stackable_with_coupon !== false,
      priority: Number(rule.priority || 0),
      lineAllocations: lines.map((l) => ({
        orderItemId: l.orderItemId,
        amount: 0,
      })),
    });
  }

  if (!candidates.length) return { lines: [], discountAmount: 0, blocksCoupon: false };

  const exclusive = candidates.filter((c) => c.exclusive || c.stackingMode === 'prevent' || c.stackingMode === 'highest_wins');
  let applied;
  if (exclusive.length) {
    applied = [exclusive.reduce((best, c) => (c.appliedAmount > best.appliedAmount ? c : best))];
  } else {
    applied = candidates.sort((a, b) => b.priority - a.priority || b.appliedAmount - a.appliedAmount);
  }

  // Cap stacked total at items total.
  let remaining = ctx.itemsTotal;
  const lines = [];
  for (const c of applied) {
    const amount = round2(Math.min(c.appliedAmount, remaining));
    if (!(amount > 0)) continue;
    remaining = round2(remaining - amount);
    lines.push({ ...c, appliedAmount: amount });
  }

  const discountAmount = round2(lines.reduce((s, l) => s + l.appliedAmount, 0));
  const blocksCoupon = lines.some((l) => l.stackableWithCoupon === false);
  return { lines, discountAmount, blocksCoupon };
}

function computeCouponAmount(coupon, itemsTotal) {
  let computed;
  if (String(coupon.discount_type).toLowerCase() === 'fixed') {
    computed = Number(coupon.discount_value || 0);
  } else {
    computed = (itemsTotal * Number(coupon.discount_value || 0)) / 100;
  }
  if (coupon.max_discount_amount != null) {
    computed = Math.min(computed, Number(coupon.max_discount_amount));
  }
  return round2(Math.min(Math.max(0, computed), itemsTotal));
}

/**
 * Validate coupon against POS rules. Returns { ok, error, code, amount } .
 */
function validateCoupon(coupon, ctx) {
  if (!coupon) return { ok: false, error: 'Coupon not found.', code: 'COUPON_NOT_FOUND' };
  if (coupon.is_active === false || coupon.deleted_at) {
    return { ok: false, error: 'Coupon is not active.', code: 'COUPON_INACTIVE' };
  }
  if (String(coupon.coupon_type || 'order').toLowerCase() !== 'order') {
    return { ok: false, error: 'This coupon cannot be used here.', code: 'COUPON_TYPE' };
  }
  if (coupon.min_order_amount != null && ctx.itemsTotal < Number(coupon.min_order_amount)) {
    return { ok: false, error: 'Order total is below the coupon minimum.', code: 'COUPON_MIN' };
  }

  const clock = clockAt(ctx.now, ctx.timezone);
  const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if (Array.isArray(coupon.valid_days) && coupon.valid_days.length > 0) {
    const today = dayMap[clock.day];
    if (!coupon.valid_days.map(String).map((d) => d.toLowerCase()).includes(today)) {
      return { ok: false, error: 'This coupon is not valid today.', code: 'COUPON_DAY' };
    }
  }

  if (coupon.start_time || coupon.end_time) {
    const minutes = clock.minutes;
    const startMinutes = parseTimeToMinutes(coupon.start_time);
    const endMinutes = parseTimeToMinutes(coupon.end_time);
    // An end earlier than the start (22:00 → 02:00) runs past midnight.
    const outside =
      startMinutes !== undefined && endMinutes !== undefined && startMinutes > endMinutes
        ? minutes < startMinutes && minutes > endMinutes
        : (startMinutes !== undefined && minutes < startMinutes) ||
          (endMinutes !== undefined && minutes > endMinutes);
    if (outside) {
      return { ok: false, error: 'This coupon is not valid at this time.', code: 'COUPON_TIME' };
    }
  }

  if (coupon.start_date) {
    const start = new Date(coupon.start_date);
    if (ctx.now < start) return { ok: false, error: 'This coupon is not active yet.', code: 'COUPON_NOT_YET' };
  }
  if (coupon.end_date) {
    const end = new Date(coupon.end_date);
    if (ctx.now > end) return { ok: false, error: 'This coupon has expired.', code: 'COUPON_EXPIRED' };
  }

  if (coupon.usage_limit != null && Number(ctx.redemptionCount || 0) >= Number(coupon.usage_limit)) {
    return { ok: false, error: 'This coupon has reached its usage limit.', code: 'COUPON_LIMIT' };
  }

  if (!coupon.stackable && ctx.discountAmount > 0) {
    return { ok: false, error: 'This coupon cannot be combined with discounts.', code: 'COUPON_STACK' };
  }
  if (ctx.blocksCoupon) {
    return { ok: false, error: 'A discount on this order cannot be combined with coupons.', code: 'COUPON_BLOCKED' };
  }

  const amount = computeCouponAmount(coupon, ctx.itemsTotal);
  if (!(amount > 0)) return { ok: false, error: 'This coupon has no discount for this order.', code: 'COUPON_ZERO' };
  return { ok: true, amount, couponId: fullId('coupon', coupon.id) || String(coupon.id), code: String(coupon.code || '') };
}

function finalizePayable({ subtotal, taxAmount, discountAmount, couponAmount }) {
  const discounts = round2(Number(discountAmount || 0) + Number(couponAmount || 0));
  const payableItems = round2(Math.max(0, Number(subtotal || 0) - discounts));
  const total = round2(payableItems + Number(taxAmount || 0));
  return { discounts, payableItems, total };
}

module.exports = {
  idOf,
  fullId,
  applyAutoDiscounts,
  validateCoupon,
  computeCouponAmount,
  finalizePayable,
  isEligibleForAuto,
};
