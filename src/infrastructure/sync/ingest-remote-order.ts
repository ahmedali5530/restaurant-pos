import { Tables } from '@/api/db/tables.ts';
import { parseOrderQueryResult } from '@/api/model/order.ts';
import { toRecordId } from '@/lib/utils.ts';
import { getPosStoreDatabase } from '@/infrastructure/pos-store/db.ts';
import { toStoreId } from '@/infrastructure/pos-store/record-id.ts';
import {
  projectSnapshotOrder,
  projectSnapshotRecords,
} from '@/infrastructure/pos-store/projection.ts';

/** Same FETCH shape the gateway snapshot uses for `order` pages. */
const ORDER_SNAPSHOT_FETCH = 'payments, order_taxes, order_discounts, extras, coupon';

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

  // Own-till CREATE already landed in Dexie with catalog-shaped ids. LIVE
  // ingest used to overwrite that row from Surreal RecordIds and drop dish names.
  try {
    const local = await getPosStoreDatabase().orders.get(key.includes(':') ? key : `order:${key}`);
    if (local) return true;
  } catch {
    // PosStore may not be open yet — fall through to the Surreal ingest.
  }

  const recordId = toRecordId(key);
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

    await projectSnapshotOrder({
      ...order,
      items: items.length
        ? items.map((row: any) => row?.id).filter(Boolean)
        : (order as any).items,
    });

    if (items.length) {
      await projectSnapshotRecords(Tables.order_items, items);
      const itemIds = items
        .map((row: any) => idOf(row?.id, 'order_item'))
        .filter((id): id is string => !!id)
        .map((id) => toRecordId(id));
      if (itemIds.length) {
        const [kitchenRows] = await db.query(
          `SELECT * FROM ${Tables.order_items_kitchen} WHERE order_item IN $itemIds`,
          { itemIds },
        );
        if (Array.isArray(kitchenRows) && kitchenRows.length) {
          await projectSnapshotRecords(Tables.order_items_kitchen, kitchenRows);
        }
      }
    }

    notifyOperationalOrdersUpdated();
    return true;
  } catch (error) {
    console.warn('Remote order ingest skipped:', error);
    return false;
  }
}
