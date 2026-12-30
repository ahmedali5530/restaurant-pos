import {Tables} from "@/api/db/tables.ts";
import type {Customer} from "@/api/model/customer.ts";
import type {Order} from "@/api/model/order.ts";
import {fetchPaidOrders} from "@/api/reports/sales/fetch.ts";
import {recordIdToString} from "@/api/reports/shared/records.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import type {DateRangeFilter, DbClient} from "@/api/reports/shared/types.ts";
import {calculateOrderItemPrice} from "@/lib/cart.ts";
import {getAppTimezone, toJsDate} from "@/lib/datetime.ts";
import {DateTime as LuxonDateTime} from "luxon";
import {
  calculateOrderNetSales,
  getInvoiceNumber,
  getOrderFilteredItems,
} from "@/lib/order.ts";
import {safeNumber, toRecordId} from "@/lib/utils.ts";

export const CUSTOMER_ANALYTICS_FETCHES = [
  "customer",
  "order_type",
  "items",
  "items.item",
  "discount",
  "order_discounts",
  "order_discounts.discount",
  "coupon",
  "coupon.coupon",
  "extras",
  "extras.order_extras",
];

const MS_PER_DAY = 86_400_000;
const UNKNOWN_ORDER_TYPE = "Unknown";
const UNKNOWN_DISH = "Unknown item";

export type CustomerAnalyticsDish = {
  name: string;
  quantity: number;
  revenue: number;
};

export type CustomerOrderTypeMix = {
  label: string;
  orders: number;
  sales: number;
};

export type CustomerRecentOrder = {
  id: string;
  invoice: string;
  createdAt: string;
  orderType: string;
  netSales: number;
};

export type CustomerAnalyticsRow = {
  customerId: string;
  name: string;
  phone: string;
  cardNumber: string;
  orderCount: number;
  netSales: number;
  averageTicket: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  averageDaysBetweenOrders: number | null;
  ordersPer30Days: number;
  topOrderType: string | null;
  topDish: string | null;
  orderTypes: CustomerOrderTypeMix[];
  topDishes: CustomerAnalyticsDish[];
  recentOrders: CustomerRecentOrder[];
};

export type UnattachedCustomerTotals = {
  orderCount: number;
  netSales: number;
};

export type CustomerAnalyticsResult = {
  customers: CustomerAnalyticsRow[];
  unattached: UnattachedCustomerTotals;
  linkedOrderCount: number;
  linkedNetSales: number;
};

export type CustomerSalesResult =
  | {found: false; matches: Array<{id: string; name: string; phone: string; cardNumber: string}>}
  | {found: true; customer: CustomerAnalyticsRow};

export type AggregateCustomerAnalyticsOptions = {
  startDate?: string;
  endDate?: string;
  query?: string;
  customerId?: string;
  dishLimit?: number;
  recentLimit?: number;
};

type CustomerBucket = {
  customerId: string;
  name: string;
  phone: string;
  cardNumber: string;
  orders: Order[];
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

const customerRecordId = (order: Order): string | null => {
  const customer = order.customer as unknown;
  if (!customer) {
    return null;
  }
  const id = recordIdToString(customer);
  return id || null;
};

const customerMeta = (order: Order, customerId: string) => {
  const customer = order.customer;
  const record = customer && typeof customer === "object" ? customer : undefined;
  return {
    customerId,
    name: record?.name?.trim() || customerId,
    phone: record?.phone != null ? String(record.phone) : "",
    cardNumber: record?.card_number ? String(record.card_number) : "",
  };
};

const orderTypeLabel = (order: Order): string =>
  order.order_type?.name
  || (typeof order.order_type === "string" ? order.order_type : UNKNOWN_ORDER_TYPE);

const dishName = (item: {item?: {name?: string} | string | null}): string => {
  if (item?.item && typeof item.item === "object" && item.item.name) {
    return item.item.name;
  }
  if (typeof item?.item === "string" && item.item) {
    return item.item;
  }
  return UNKNOWN_DISH;
};

const matchesQuery = (row: Pick<CustomerAnalyticsRow, "name" | "phone" | "cardNumber" | "customerId">, query?: string): boolean => {
  const needle = query?.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return [row.name, row.phone, row.cardNumber, row.customerId]
    .some((value) => value.toLowerCase().includes(needle));
};

const parseAnalyticsBoundary = (value?: string): Date | null => {
  if (!value?.trim()) {
    return null;
  }
  const trimmed = value.trim();
  const timezone = getAppTimezone();
  const format = (import.meta.env.VITE_DATE_TIME_FORMAT as string) || "yyyy-MM-dd HH:mm";
  const fromFormat = LuxonDateTime.fromFormat(trimmed, format, {zone: timezone});
  if (fromFormat.isValid) {
    return fromFormat.toJSDate();
  }
  const dateOnly = LuxonDateTime.fromFormat(trimmed, "yyyy-MM-dd", {zone: timezone});
  if (dateOnly.isValid) {
    return dateOnly.toJSDate();
  }
  const iso = LuxonDateTime.fromISO(trimmed, {zone: timezone});
  if (iso.isValid) {
    return iso.toJSDate();
  }
  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

const rangeSpanDays = (
  first: Date,
  last: Date,
  startDate?: string,
  endDate?: string,
): number => {
  const start = parseAnalyticsBoundary(startDate) ?? first;
  const end = parseAnalyticsBoundary(endDate) ?? last;
  const span = (end.getTime() - start.getTime()) / MS_PER_DAY;
  return Math.max(1, Number.isFinite(span) ? span : 1);
};

const toIso = (value: Date): string => value.toISOString();

const summarizeCustomer = (
  bucket: CustomerBucket,
  options: AggregateCustomerAnalyticsOptions,
): CustomerAnalyticsRow => {
  const dishLimit = options.dishLimit ?? 5;
  const recentLimit = options.recentLimit ?? 10;
  const sorted = [...bucket.orders].sort(
    (a, b) => toJsDate(a.created_at).getTime() - toJsDate(b.created_at).getTime(),
  );

  const orderCount = sorted.length;
  const netSales = sorted.reduce((sum, order) => sum + calculateOrderNetSales(order), 0);
  const first = sorted[0] ? toJsDate(sorted[0].created_at) : null;
  const last = sorted[orderCount - 1] ? toJsDate(sorted[orderCount - 1].created_at) : null;

  const averageDaysBetweenOrders =
    orderCount >= 2 && first && last
      ? round2((last.getTime() - first.getTime()) / MS_PER_DAY / (orderCount - 1))
      : null;

  const spanDays = first && last
    ? rangeSpanDays(first, last, options.startDate, options.endDate)
    : 1;
  const ordersPer30Days = round2((orderCount / spanDays) * 30);

  const orderTypeMap = new Map<string, CustomerOrderTypeMix>();
  const dishMap = new Map<string, CustomerAnalyticsDish>();

  for (const order of sorted) {
    const label = orderTypeLabel(order);
    const mix = orderTypeMap.get(label) ?? {label, orders: 0, sales: 0};
    mix.orders += 1;
    mix.sales += calculateOrderNetSales(order);
    orderTypeMap.set(label, mix);

    for (const item of getOrderFilteredItems(order)) {
      const name = dishName(item);
      const current = dishMap.get(name) ?? {name, quantity: 0, revenue: 0};
      current.quantity += safeNumber(item.quantity || 1);
      current.revenue += safeNumber(calculateOrderItemPrice(item));
      dishMap.set(name, current);
    }
  }

  const orderTypes = Array.from(orderTypeMap.values())
    .map((row) => ({...row, sales: round2(row.sales)}))
    .sort((a, b) => b.sales - a.sales || b.orders - a.orders);
  const topDishes = Array.from(dishMap.values())
    .map((row) => ({...row, revenue: round2(row.revenue)}))
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, dishLimit);

  const recentOrders = [...sorted]
    .reverse()
    .slice(0, recentLimit)
    .map((order) => ({
      id: recordIdToString(order.id) || String(order.id ?? ""),
      invoice: getInvoiceNumber(order),
      createdAt: toIso(toJsDate(order.created_at)),
      orderType: orderTypeLabel(order),
      netSales: round2(calculateOrderNetSales(order)),
    }));

  return {
    customerId: bucket.customerId,
    name: bucket.name,
    phone: bucket.phone,
    cardNumber: bucket.cardNumber,
    orderCount,
    netSales: round2(netSales),
    averageTicket: orderCount ? round2(netSales / orderCount) : 0,
    firstOrderAt: first ? toIso(first) : null,
    lastOrderAt: last ? toIso(last) : null,
    averageDaysBetweenOrders,
    ordersPer30Days,
    topOrderType: orderTypes[0]?.label ?? null,
    topDish: topDishes[0]?.name ?? null,
    orderTypes,
    topDishes,
    recentOrders,
  };
};

/** Rank linked customers from paid orders. Walk-in / unattached checks stay in `unattached`. */
export const aggregateCustomerAnalytics = (
  orders: Order[],
  options: AggregateCustomerAnalyticsOptions = {},
): CustomerAnalyticsResult => {
  const buckets = new Map<string, CustomerBucket>();
  const unattached: UnattachedCustomerTotals = {orderCount: 0, netSales: 0};

  for (const order of orders) {
    const customerId = customerRecordId(order);
    const netSales = calculateOrderNetSales(order);
    if (!customerId) {
      unattached.orderCount += 1;
      unattached.netSales += netSales;
      continue;
    }

    const existing = buckets.get(customerId);
    if (existing) {
      existing.orders.push(order);
      continue;
    }

    buckets.set(customerId, {
      ...customerMeta(order, customerId),
      orders: [order],
    });
  }

  const wantedId = options.customerId ? recordIdToString(options.customerId) : "";
  const customers = Array.from(buckets.values())
    .map((bucket) => summarizeCustomer(bucket, options))
    .filter((row) => !wantedId || row.customerId === wantedId)
    .filter((row) => matchesQuery(row, options.query))
    .sort((a, b) => b.netSales - a.netSales || b.orderCount - a.orderCount || a.name.localeCompare(b.name));

  const linkedOrderCount = customers.reduce((sum, row) => sum + row.orderCount, 0);
  const linkedNetSales = round2(customers.reduce((sum, row) => sum + row.netSales, 0));

  return {
    customers,
    unattached: {
      orderCount: unattached.orderCount,
      netSales: round2(unattached.netSales),
    },
    linkedOrderCount,
    linkedNetSales,
  };
};

export const getCustomerAnalytics = async (
  db: DbClient,
  options: DateRangeFilter & AggregateCustomerAnalyticsOptions & {limit?: number} = {},
): Promise<CustomerAnalyticsResult> => {
  const {limit, query, customerId, dishLimit, recentLimit, ...dateRange} = options;
  const orders = await fetchPaidOrders(db, {
    ...dateRange,
    customerIds: customerId ? [customerId] : undefined,
    fetches: CUSTOMER_ANALYTICS_FETCHES,
  });
  const result = aggregateCustomerAnalytics(orders, {
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    query,
    customerId,
    dishLimit,
    recentLimit,
  });

  if (limit && limit > 0) {
    return {...result, customers: result.customers.slice(0, limit)};
  }
  return result;
};

const customerLookupHaystack = (customer: Customer): string =>
  [customer.name, customer.phone != null ? String(customer.phone) : "", customer.card_number ?? "", recordIdToString(customer.id)]
    .join(" ")
    .toLowerCase();

const lookupCustomers = async (db: DbClient, query: string): Promise<Customer[]> => {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }

  const result = await db.query(
    `SELECT * FROM ${Tables.customers}`,
  );
  const customers = unwrapQueryResult<Customer>(result);
  const exact = customers.filter((customer) => {
    const phone = customer.phone != null ? String(customer.phone).toLowerCase() : "";
    const card = String(customer.card_number ?? "").toLowerCase();
    const id = recordIdToString(customer.id).toLowerCase();
    return phone === needle || card === needle || id === needle || `customer:${needle}` === id;
  });
  if (exact.length) {
    return exact;
  }
  return customers.filter((customer) => customerLookupHaystack(customer).includes(needle));
};

const emptyCustomerRow = (customer: Customer): CustomerAnalyticsRow => ({
  customerId: recordIdToString(customer.id),
  name: customer.name ?? recordIdToString(customer.id),
  phone: customer.phone != null ? String(customer.phone) : "",
  cardNumber: customer.card_number ? String(customer.card_number) : "",
  orderCount: 0,
  netSales: 0,
  averageTicket: 0,
  firstOrderAt: null,
  lastOrderAt: null,
  averageDaysBetweenOrders: null,
  ordersPer30Days: 0,
  topOrderType: null,
  topDish: null,
  orderTypes: [],
  topDishes: [],
  recentOrders: [],
});

/** One customer's frequency, mix, dishes, and recent paid orders. */
export const getCustomerSales = async (
  db: DbClient,
  options: DateRangeFilter & {
    customerId?: string;
    query?: string;
    dishLimit?: number;
    recentLimit?: number;
  },
): Promise<CustomerSalesResult> => {
  let customerId = options.customerId ? recordIdToString(options.customerId) || String(options.customerId) : "";

  if (!customerId && options.query) {
    const matches = await lookupCustomers(db, options.query);
    if (matches.length !== 1) {
      return {
        found: false,
        matches: matches.slice(0, 10).map((customer) => ({
          id: recordIdToString(customer.id),
          name: customer.name ?? "",
          phone: customer.phone != null ? String(customer.phone) : "",
          cardNumber: customer.card_number ? String(customer.card_number) : "",
        })),
      };
    }
    customerId = recordIdToString(matches[0].id);
  }

  if (!customerId) {
    return {found: false, matches: []};
  }

  const customerResult = await db.query(
    `SELECT * FROM ${Tables.customers} WHERE id = $id`,
    {id: toRecordId(customerId)},
  );
  const customerRow = unwrapQueryResult<Customer>(customerResult)[0];

  const analytics = await getCustomerAnalytics(db, {
    startDate: options.startDate,
    endDate: options.endDate,
    branchIds: options.branchIds,
    customerId,
    dishLimit: options.dishLimit ?? 8,
    recentLimit: options.recentLimit ?? 12,
  });

  const row = analytics.customers[0];
  if (row) {
    return {found: true, customer: row};
  }

  if (customerRow?.id) {
    return {found: true, customer: emptyCustomerRow(customerRow)};
  }

  return {found: false, matches: []};
};
