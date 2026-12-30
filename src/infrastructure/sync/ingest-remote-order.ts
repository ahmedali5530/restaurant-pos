import { Tables } from '@/api/db/tables.ts';
import { parseOrderQueryResult } from '@/api/model/order.ts';
import { toRecordId } from '@/lib/utils.ts';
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
): Promise<boolean> {
  const key = idOf(orderId, 'order');
  if (!key || !db?.query) return false;

  const storeKey = key.includes(':') ? key : `order:${key}`;
  const recordId = toRecordId(key);

  const projectChildren = async (items: any[]) => {
    if (!items.length) return;
    await projectSnapshotRecords(Tables.order_items, items);
    const itemIds = items
      .map((row: any) => idOf(row?.id, 'order_item'))
      .filter((id): id is string => !!id)
      .map((id) => toRecordId(id));
    if (!itemIds.length) return;
    const [kitchenRows] = await db.query(
      `SELECT * FROM ${Tables.order_items_kitchen} WHERE order_item IN $itemIds`,
      { itemIds },
    );
    if (Array.isArray(kitchenRows) && kitchenRows.length) {
      await projectSnapshotRecords(Tables.order_items_kitchen, kitchenRows);
    }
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
      if (order) {
        await projectOrderCustomer(order);
        await projectSnapshotOrder({
          ...order,
          items: items.length
            ? items.map((row: any) => row?.id).filter(Boolean)
            : (order as any).items,
        });
      }
      await projectChildren(items);
      notifyOperationalOrdersUpdated();
      return true;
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

    await projectOrderCustomer(order);
    await projectSnapshotOrder({
      ...order,
      items: items.length
        ? items.map((row: any) => row?.id).filter(Boolean)
        : (order as any).items,
    });

    await projectChildren(items);

    notifyOperationalOrdersUpdated();
    return true;
  } catch (error) {
    console.warn('Remote order ingest skipped:', error);
    return false;
  }
}

/** Pull open WhatsApp and delivery tickets that never wrote a sync_event. */
export async function ingestOpenRemoteOrders(db: any): Promise<void> {
  if (!db?.query) return;
  try {
    const [rows] = await db.query(
      `SELECT id, created_at FROM order WHERE deleted_at = none AND status IN ['Pending', 'In Progress'] AND (tags CONTAINS 'WhatsApp' OR delivery != NONE) ORDER BY created_at DESC LIMIT 40`,
    );
    const list = Array.isArray(rows) ? rows : [];
    for (const row of list) {
      const orderId = toStoreId(row?.id, 'order') || '';
      if (orderId) await ingestRemoteOrderFromSurreal(db, orderId);
    }
  } catch (error) {
    console.warn('Open remote order ingest skipped:', error);
  }
}
