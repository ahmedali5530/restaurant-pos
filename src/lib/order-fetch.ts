import {
  Order,
  ORDER_CARD_FETCHES,
  ORDER_FETCHES,
  parseOrderQueryResult,
} from "@/api/model/order.ts";
import {Tables} from "@/api/db/tables.ts";
import {qualifyRecordId, toQueryRecordId} from "@/api/reports/shared/records.ts";
import {posStore} from "@/infrastructure/pos-store/pos-store.ts";
import {mergeOrderCardSnapshot, orderItemsNeedRemoteDishes} from "@/lib/pos-order-merge.ts";

type DbQuery = {
  query: (sql: string, vars?: Record<string, unknown>) => Promise<unknown>;
};

const CARD_HYDRATE_CONCURRENCY = 4;
let cardHydrateActive = 0;
const cardHydrateWaiters: Array<() => void> = [];

const acquireCardHydrateSlot = (): Promise<void> => {
  if (cardHydrateActive < CARD_HYDRATE_CONCURRENCY) {
    cardHydrateActive += 1;
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    cardHydrateWaiters.push(() => {
      cardHydrateActive += 1;
      resolve();
    });
  });
};

const releaseCardHydrateSlot = () => {
  cardHydrateActive = Math.max(0, cardHydrateActive - 1);
  const next = cardHydrateWaiters.shift();
  if (next) {
    next();
  }
};

/** Dexie / Surreal share the same `order:…` key form. */
const qualifiedOrderId = (orderId: unknown): string =>
  qualifyRecordId(orderId, Tables.orders);

export async function fetchOrderById(
  db: DbQuery,
  orderId: unknown,
  fetches: string[],
  options?: {limitConcurrency?: boolean},
): Promise<Order | undefined> {
  const qualified = qualifiedOrderId(orderId);
  if (!qualified) {
    return undefined;
  }

  const limitConcurrency = options?.limitConcurrency === true;
  if (limitConcurrency) {
    await acquireCardHydrateSlot();
  }

  try {
    const result = await db.query(
      `SELECT * FROM ONLY $orderId FETCH ${fetches.join(", ")}`,
      {orderId: toQueryRecordId(qualified, Tables.orders)},
    );
    return parseOrderQueryResult(result);
  } finally {
    if (limitConcurrency) {
      releaseCardHydrateSlot();
    }
  }
}

/**
 * PosStore first: Dexie already holds items, payments, taxes, discounts, extras,
 * coupon and customer for every recent order, so the hydrated local copy is the
 * critical-path read. Surreal FETCH fills orders the terminal has never seen
 * and local lines whose dish name did not join.
 */
async function fetchOrderLocalFirst(
  db: DbQuery,
  orderId: unknown,
  fetches: string[],
  options?: {limitConcurrency?: boolean},
): Promise<Order | undefined> {
  const key = qualifiedOrderId(orderId);
  if (!key) {
    return undefined;
  }

  const local = await posStore.getOrderHydrated(key).catch(() => null);
  if (local && !orderItemsNeedRemoteDishes(local)) {
    return local as unknown as Order;
  }
  try {
    const remote = await fetchOrderById(db, key, fetches, options);
    if (remote && local) {
      return mergeOrderCardSnapshot(local, remote) as Order;
    }
    return remote ?? (local as unknown as Order | undefined);
  } catch (error) {
    console.warn('Remote order fetch failed (offline?)', error);
    return (local as unknown as Order | undefined);
  }
}

/** Medium graph for order cards / table-row totals (no depth-3 modifier dishes). */
export async function fetchOrderCard(
  db: DbQuery,
  orderId: unknown,
): Promise<Order | undefined> {
  return fetchOrderLocalFirst(db, orderId, ORDER_CARD_FETCHES, {limitConcurrency: true});
}

/** Full graph for pay / split / print / cancel / refund. */
export async function fetchOrderFull(
  db: DbQuery,
  orderId: unknown,
): Promise<Order | undefined> {
  return fetchOrderLocalFirst(db, orderId, ORDER_FETCHES, {limitConcurrency: false});
}

export const orderSnapshotKey = (
  order: Pick<Order, "id" | "status" | "created_at" | "invoice_number"> & {
    updated_at?: unknown;
    server_version?: unknown;
    items?: unknown;
  },
): string => {
  const items = order.items;
  const itemSig = Array.isArray(items)
    ? items
        .map((line: any) => {
          if (line == null || typeof line !== 'object') return String(line ?? '');
          return [
            String(line.id ?? ''),
            line.deleted_at ? '1' : '0',
            String(line.quantity ?? ''),
            String(line.price ?? ''),
          ].join('/');
        })
        .join(',')
    : String(items ?? '');
  return [
    String(order.id),
    order.status ?? "",
    String(order.created_at ?? ""),
    String(order.invoice_number ?? ""),
    String(order.updated_at ?? ""),
    String(order.server_version ?? ""),
    itemSig,
  ].join(":");
};
