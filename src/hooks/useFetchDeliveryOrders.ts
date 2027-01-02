import { useState, useCallback, useEffect, useRef } from "react";
import { Order, OrderStatus } from "@/api/model/order.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { useDB } from "@/api/db/db.ts";
import { ingestOpenRemoteOrders } from "@/infrastructure/sync/ingest-remote-order.ts";

export interface UseFetchDeliveryOrdersOptions {
  enabled?: boolean;
}

const REFRESH_DEBOUNCE_MS = 150;

function deliveryOrdersFingerprint(list: Order[]): string {
  let hash = 5381;
  for (const order of list) {
    const delivery = (order as any)?.delivery;
    const rider = delivery?.rider;
    const piece = [
      String(order.id),
      String(order.status ?? ""),
      String(order.updated_at ?? ""),
      String(delivery?.state ?? ""),
      rider != null ? String(rider.id ?? rider) : "",
      Array.isArray(order.items) ? order.items.length : 0,
    ].join("|");
    for (let i = 0; i < piece.length; i += 1) {
      hash = ((hash << 5) + hash) ^ piece.charCodeAt(i);
    }
  }
  return `${list.length}:${hash >>> 0}`;
}

export const useFetchDeliveryOrders = (options: UseFetchDeliveryOrdersOptions = {}) => {
  const { enabled = true } = options;
  const db = useDB();
  const dbRef = useRef(db);
  dbRef.current = db;

  const [deliveryOrders, setDeliveryOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<Error | null>(null);
  const fingerprintRef = useRef<string>("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialRef = useRef(true);

  const fetchDeliveryOrders = useCallback(async (opts?: { showLoading?: boolean; ingest?: boolean }) => {
    if (!enabled) return;

    const showLoading = opts?.showLoading === true || initialRef.current;
    try {
      if (showLoading) setLoading(true);
      setError(null);

      // Write events already mean Dexie changed. Re-querying Surreal here
      // retriggers ingest notifications and loops the open-order catch-up.
      if (opts?.ingest !== false) {
        await ingestOpenRemoteOrders(dbRef.current);
      }
      const orders = (await posStore.getDeliveryOrdersHydrated([
        OrderStatus["In Progress"],
        OrderStatus.Pending,
      ])) as unknown as Order[];

      const nextKey = deliveryOrdersFingerprint(orders);
      if (nextKey !== fingerprintRef.current) {
        fingerprintRef.current = nextKey;
        setDeliveryOrders(orders);
      }
    } catch (err) {
      console.error("Error fetching delivery orders:", err);
      setError(err instanceof Error ? err : new Error(String(err)));
      fingerprintRef.current = "";
      setDeliveryOrders([]);
    } finally {
      initialRef.current = false;
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      fingerprintRef.current = "";
      initialRef.current = true;
      setDeliveryOrders([]);
      setLoading(false);
      setError(null);
      return;
    }
    void fetchDeliveryOrders({ showLoading: true });

    const onWrite = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        void fetchDeliveryOrders({ showLoading: false, ingest: false });
      }, REFRESH_DEBOUNCE_MS);
    };
    window.addEventListener("posr-posstore-write", onWrite);
    window.addEventListener("posr-operational-orders-updated", onWrite);
    const pollId = window.setInterval(
      () => void fetchDeliveryOrders({ showLoading: false }),
      5_000,
    );
    return () => {
      window.removeEventListener("posr-posstore-write", onWrite);
      window.removeEventListener("posr-operational-orders-updated", onWrite);
      window.clearInterval(pollId);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [enabled, fetchDeliveryOrders]);

  return {
    deliveryOrders,
    loading,
    error,
    refetch: fetchDeliveryOrders,
  };
};
