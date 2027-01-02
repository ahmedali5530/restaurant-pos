import { Tables } from '@/api/db/tables.ts';
import { parseOrderQueryResult } from '@/api/model/order.ts';
import { toRecordId } from '@/lib/utils.ts';
import { toJsDate } from '@/lib/datetime.ts';
import { getPosStoreDatabase } from '@/infrastructure/pos-store/db.ts';
import { toStoreId } from '@/infrastructure/pos-store/record-id.ts';
import {
  projectSnapshotOrder,
  projectSnapshotRecords,
} from '@/infrastructure/pos-store/projection.ts';

function isWhatsappTags(tags: unknown): boolean {
  return Array.isArray(tags) && tags.map(String).includes('WhatsApp');
}

/** Same FETCH shape the gateway snapshot uses for `order` pages. */
const ORDER_SNAPSHOT_FETCH = 'payments, order_taxes, order_discounts, extras, coupon, customer, order_type';

async function projectOrderCustomer(order: any): Promise<void> {
  const customer = order?.customer;
  if (!customer || typeof customer !== 'object') return;
  const id = toStoreId(customer.id ?? customer, 'customer');
  if (!id) return;
  await getPosStoreDatabase().customers.put({
    ...customer,
    id,
  });
}

function notifyOperationalOrdersUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('posr-posstore-write'));
  window.dispatchEvent(new CustomEvent('posr-operational-orders-updated'));
}

function idOf(value: unknown, table?: string): string | null {
  return toStoreId(value, table);
}

function token(value: unknown, table?: string): string {
  if (value == null) return '';
  return toStoreId(value, table) ?? String(value);
}

function iso(value: unknown): string {
  if (value == null || value === '') return '';
  try {
    const date = toJsDate(value as any);
    if (date instanceof Date && Number.isFinite(date.getTime())) {
      return date.toISOString();
    }
  } catch {
    // Fall through to the raw string.
  }
  return String(value);
}

function deliveryKey(delivery: unknown): string {
  if (delivery == null || delivery === 'NONE' || delivery === 'none') return '';
  if (Array.isArray(delivery)) {
    return delivery.map((entry) => deliveryKey(entry)).join(',');
  }
  if (typeof delivery === 'object') {
    const row = delivery as Record<string, unknown>;
    return [
      String(row.state ?? ''),
      token(row.rider, 'user'),
      String(row.address ?? ''),
      String(row.lat ?? ''),
      String(row.lng ?? ''),
    ].join(':');
  }
  return String(delivery);
}

/** Stable identity for a remote snapshot vs the Dexie copy after projection. */
export function ingestSnapshotKey(order: any, items: any[] = [], kitchen: any[] = []): string {
  const tags = Array.isArray(order?.tags) ? [...order.tags].map(String).sort().join(',') : '';
  const itemKey = [...items]
    .map((row) => [
      token(row?.id, 'order_item'),
      token(row?.item, 'menu_item'),
      String(row?.quantity ?? ''),
      String(row?.price ?? ''),
      row?.deleted_at ? iso(row.deleted_at) : '',
      String(row?.is_suspended ?? ''),
      String(row?.comments ?? row?.notes ?? ''),
    ].join(':'))
    .sort()
    .join(',');
  const kitchenKey = [...kitchen]
    .map((row) => [
      token(row?.id, 'order_item_kitchen'),
      token(row?.order_item, 'order_item'),
      String(row?.status ?? ''),
      row?.activated_at != null ? iso(row.activated_at) : '',
      row?.completed_at != null ? iso(row.completed_at) : '',
      token(row?.stage, 'workflow_stage'),
    ].join(':'))
    .sort()
    .join(',');
  return [
    token(order?.id, 'order'),
    String(order?.status ?? ''),
    iso(order?.updated_at),
    tags,
    token(
      order?.customer && typeof order.customer === 'object'
        ? (order.customer.id ?? order.customer)
        : order?.customer,
      'customer',
    ),
    deliveryKey(order?.delivery),
    itemKey,
    kitchenKey,
  ].join('|');
}

async function localSnapshotKey(storeKey: string): Promise<string | null> {
  try {
    const db = getPosStoreDatabase();
    const order = await db.orders.get(storeKey);
    if (!order) return null;
    const items = await db.orderItems.where('order').equals(storeKey).toArray();
    const itemIds = items.map((row) => String(row.id));
    const kitchen = itemIds.length
      ? await db.orderItemKitchens.where('order_item').anyOf(itemIds).toArray()
      : [];
    return ingestSnapshotKey(order, items, kitchen);
  } catch {
    return null;
  }
}

async function fetchKitchenRows(db: any, items: any[]): Promise<any[]> {
  const itemIds = items
    .map((row: any) => idOf(row?.id, 'order_item'))
    .filter((id): id is string => !!id)
    .map((id) => toRecordId(id));
  if (!itemIds.length) return [];
  const [kitchenRows] = await db.query(
    `SELECT * FROM ${Tables.order_items_kitchen} WHERE order_item IN $itemIds`,
    { itemIds },
  );
  return Array.isArray(kitchenRows) ? kitchenRows : [];
}

async function projectRemoteSnapshot(
  storeKey: string,
  order: any | null,
  items: any[],
  kitchenRows: any[],
): Promise<boolean> {
  const localKey = await localSnapshotKey(storeKey);
  if (
    order
    && localKey
    && localKey === ingestSnapshotKey(order, items, kitchenRows)
  ) {
    return false;
  }

  if (order) {
    await projectOrderCustomer(order);
    await projectSnapshotOrder({
      ...order,
      items: items.length
        ? items.map((row: any) => row?.id).filter(Boolean)
        : (order as any).items,
    });
  }
  if (items.length) {
    await projectSnapshotRecords(Tables.order_items, items);
  }
  if (kitchenRows.length) {
    await projectSnapshotRecords(Tables.order_items_kitchen, kitchenRows);
  }
  return true;
}

export function hasDeliveryLivePayload(row: unknown): boolean {
  if (!row || typeof row !== 'object') return false;
  const delivery = (row as { delivery?: unknown }).delivery;
  if (delivery == null || delivery === 'NONE' || delivery === 'none') return false;
  if (Array.isArray(delivery)) return delivery.length > 0;
  if (typeof delivery === 'object') return Object.keys(delivery as object).length > 0;
  return Boolean(delivery);
}

/**
 * Online catch-up for orders created outside this till's outbox (delivery app,
 * self-order echo races, etc.). Surreal LIVE used to drive the UI directly;
 * after PosStore, LIVE only wakes `/sync/pull` — and remote creates that never
 * append `sync_event` never land in Dexie until Reload cache.
 *
 * SELECT the order (+ items / kitchen stages) and project into Dexie so the
 * delivery board / popup refresh immediately. Still call scheduleSynchronize
 * afterward for cursor consistency.
 */
export async function ingestRemoteOrderFromSurreal(
  db: any,
  orderId: string,
  options?: { notify?: boolean },
): Promise<boolean> {
  const key = idOf(orderId, 'order');
  if (!key || !db?.query) return false;

  const storeKey = key.includes(':') ? key : `order:${key}`;
  const recordId = toRecordId(key);
  const shouldNotify = options?.notify !== false;

  const finish = (changed: boolean, ok: boolean) => {
    if (changed && shouldNotify) notifyOperationalOrdersUpdated();
    return ok;
  };

  // Own-till CREATE already landed in Dexie with catalog-shaped ids. LIVE
  // ingest used to overwrite that row from Surreal RecordIds and drop dish names.
  // WhatsApp / delivery tickets still need their items and kitchen rows filled in.
  try {
    const local = await getPosStoreDatabase().orders.get(storeKey);
    if (local) {
      let remote = isWhatsappTags((local as any).tags) || hasDeliveryLivePayload(local);
      if (!remote) {
        const [peekRaw] = await db.query(
          `SELECT tags, delivery FROM ONLY $id`,
          { id: recordId },
        );
        const peek = peekRaw && typeof peekRaw === 'object' ? peekRaw as { tags?: unknown; delivery?: unknown } : null;
        remote = Boolean(peek && (isWhatsappTags(peek.tags) || hasDeliveryLivePayload(peek)));
      }
      if (!remote) return true;

      const [orderRaw] = await db.query(
        `SELECT * FROM ONLY $id FETCH ${ORDER_SNAPSHOT_FETCH}`,
        { id: recordId },
      );
      const order =
        parseOrderQueryResult(orderRaw)
        ?? (orderRaw && typeof orderRaw === 'object' && 'id' in orderRaw ? orderRaw : null);
      const [itemRows] = await db.query(
        `SELECT * FROM ${Tables.order_items} WHERE order = $id`,
        { id: recordId },
      );
      const items = Array.isArray(itemRows) ? itemRows : [];
      const kitchenRows = await fetchKitchenRows(db, items);
      const changed = await projectRemoteSnapshot(storeKey, order, items, kitchenRows);
      return finish(changed, true);
    }
  } catch {
    // PosStore may not be open yet — fall through to the Surreal ingest.
  }

  try {
    const [orderRaw] = await db.query(
      `SELECT * FROM ONLY $id FETCH ${ORDER_SNAPSHOT_FETCH}`,
      { id: recordId },
    );
    const order =
      parseOrderQueryResult(orderRaw)
      ?? (orderRaw && typeof orderRaw === 'object' && 'id' in orderRaw ? orderRaw : null);
    if (!order) return false;

    const [itemRows] = await db.query(
      `SELECT * FROM ${Tables.order_items} WHERE order = $id`,
      { id: recordId },
    );
    const items = Array.isArray(itemRows) ? itemRows : [];
    const kitchenRows = await fetchKitchenRows(db, items);
    const changed = await projectRemoteSnapshot(storeKey, order, items, kitchenRows);
    return finish(changed, true);
  } catch (error) {
    console.warn('Remote order ingest skipped:', error);
    return false;
  }
}

let openIngest: Promise<void> | null = null;

/** Pull open WhatsApp and delivery tickets that never wrote a sync_event. */
export async function ingestOpenRemoteOrders(db: any): Promise<void> {
  if (!db?.query) return;
  if (openIngest) return openIngest;
  openIngest = runOpenRemoteIngest(db).finally(() => {
    openIngest = null;
  });
  return openIngest;
}

async function runOpenRemoteIngest(db: any): Promise<void> {
  try {
    const [rows] = await db.query(
      `SELECT id, created_at FROM order WHERE deleted_at = none AND status IN ['Pending', 'In Progress'] AND (tags CONTAINS 'WhatsApp' OR delivery != NONE) ORDER BY created_at DESC LIMIT 40`,
    );
    const list = Array.isArray(rows) ? rows : [];
    let changed = false;
    for (const row of list) {
      const orderId = toStoreId(row?.id, 'order') || '';
      if (!orderId) continue;
      const storeKey = orderId.includes(':') ? orderId : `order:${orderId}`;
      const before = await localSnapshotKey(storeKey);
      await ingestRemoteOrderFromSurreal(db, orderId, { notify: false });
      const after = await localSnapshotKey(storeKey);
      if (before !== after) changed = true;
    }
    if (changed) notifyOperationalOrdersUpdated();
  } catch (error) {
    console.warn('Open remote order ingest skipped:', error);
  }
}
