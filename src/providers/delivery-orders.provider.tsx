import React, { createContext, useEffect, useMemo, useState, useCallback, ReactNode, useRef } from "react";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { Order } from "@/api/model/order.ts";
import { useFetchDeliveryOrders } from "@/hooks/useFetchDeliveryOrders.ts";
import { dispatchPrint } from "@/lib/print.service.ts";
import { PRINT_TYPE } from "@/lib/print.registry.tsx";
import { useAtom } from "jotai";
import { appPage } from "@/store/jotai";
import { LiveSubscription } from "surrealdb";
import { toJsDate } from "@/lib/datetime.ts";
import { getUserModules } from "@/lib/access.rules.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { terminalSyncService } from "@/infrastructure/sync/sync-service.ts";
import {
  hasDeliveryLivePayload,
  ingestRemoteOrderFromSurreal,
} from "@/infrastructure/sync/ingest-remote-order.ts";
import { useDatabase } from "@/hooks/useDatabase.ts";

export interface DeliveryOrdersProviderState {
  deliveryOrders: Order[];
  selectedOrder: Order | null;
  openOrderPopup: (order: Order) => void;
  closeOrderPopup: () => void;
  isPopupOpen: boolean;
  refetchDeliveryOrders: () => Promise<void>;
}

export const DeliveryOrdersContext = createContext<DeliveryOrdersProviderState | undefined>(undefined);

export interface DeliveryOrdersProviderProps {
  children: ReactNode;
}

export const DeliveryOrdersProvider: React.FC<DeliveryOrdersProviderProps> = ({ children }) => {
  const db = useDB();
  const dbRef = useRef(db);
  dbRef.current = db;
  const { isEffectivelyConnected } = useDatabase();
  const [{ user }] = useAtom(appPage);

  const canUseDeliveryOrders = Boolean(
    user && getUserModules(user).includes("delivery")
  );

  const { deliveryOrders, refetch: fetchDeliveryOrders } = useFetchDeliveryOrders({
    enabled: canUseDeliveryOrders,
  });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const processedOrderIdsRef = useRef<Set<string>>(new Set());
  const initialLoadDoneRef = useRef(false);

  const openOrderPopup = useCallback((order: Order) => {
    setSelectedOrder(order);
    setIsPopupOpen(true);
  }, []);

  const closeOrderPopup = useCallback(() => {
    setIsPopupOpen(false);
    setSelectedOrder(null);
  }, []);

  useEffect(() => {
    if (!canUseDeliveryOrders) {
      processedOrderIdsRef.current = new Set();
      initialLoadDoneRef.current = false;
      setSelectedOrder(null);
      setIsPopupOpen(false);
    }
  }, [canUseDeliveryOrders]);

  // Keep popup order in sync when the list refreshes (fingerprint, not JSON.stringify).
  useEffect(() => {
    if (!canUseDeliveryOrders || !isPopupOpen || !selectedOrder) return;
    const selectedOrderId = selectedOrder.id.toString();
    const updatedOrder = deliveryOrders.find(
      (o) => o.id.toString() === selectedOrderId,
    );
    if (!updatedOrder) return;
    const prev = [
      String(selectedOrder.status),
      String((selectedOrder as any).updated_at ?? ""),
      String((selectedOrder as any).delivery?.state ?? ""),
      String((selectedOrder as any).delivery?.rider?.id
        ?? (selectedOrder as any).delivery?.rider ?? ""),
    ].join("|");
    const next = [
      String(updatedOrder.status),
      String((updatedOrder as any).updated_at ?? ""),
      String((updatedOrder as any).delivery?.state ?? ""),
      String((updatedOrder as any).delivery?.rider?.id
        ?? (updatedOrder as any).delivery?.rider ?? ""),
    ].join("|");
    if (prev !== next) setSelectedOrder(updatedOrder);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selectedOrder read intentionally
  }, [deliveryOrders, isPopupOpen, canUseDeliveryOrders]);

  // Track processed orders — on first load mark all existing as processed (no auto-popup),
  // on subsequent fetches only open popup for genuinely new orders.
  useEffect(() => {
    if (!canUseDeliveryOrders) return;
    if (!initialLoadDoneRef.current) {
      deliveryOrders.forEach(order => {
        processedOrderIdsRef.current.add(order.id.toString());
      });
      initialLoadDoneRef.current = true;
      return;
    }

    const newOrders = deliveryOrders.filter(order =>
      !processedOrderIdsRef.current.has(order.id.toString())
    );

    // Mark ALL new orders as processed at once
    newOrders.forEach(order => {
      processedOrderIdsRef.current.add(order.id.toString());
    });

    if (newOrders.length > 0) {
      const newestOrder = newOrders.sort((a, b) =>
        toJsDate(b.created_at).getTime() - toJsDate(a.created_at).getTime()
      )[0];

      setSelectedOrder(newestOrder);
      setIsPopupOpen(true);

      void (async () => {
        try {
          const fullOrder =
            ((await posStore.getOrderHydrated(String(newestOrder.id))) as Order | null) ??
            newestOrder;
          if (hasDeliveryLivePayload(fullOrder) || hasDeliveryLivePayload(newestOrder)) {
            void dispatchPrint(dbRef.current, PRINT_TYPE.delivery_bill, {
              order: fullOrder,
              userId: user?.id,
            });
          }
        } catch (err) {
          console.error("Error printing delivery order:", err);
        }
      })();
    }
  }, [deliveryOrders, canUseDeliveryOrders, user?.id]);

  // Online: LIVE projects remote delivery creates into Dexie, then wakes sync.
  // Do NOT depend on `db` / `fetchDeliveryOrders` — useDB() is a new object every
  // render and would kill/re-subscribe in a loop (delivery screen flicker).
  useEffect(() => {
    if (!canUseDeliveryOrders || !isEffectivelyConnected) return;

    let isMounted = true;
    let querySubscription: LiveSubscription | null = null;
    let ingestTimer: ReturnType<typeof setTimeout> | null = null;
    const pendingIngest = new Set<string>();

    const flushIngest = () => {
      ingestTimer = null;
      if (!isMounted || pendingIngest.size === 0) return;
      const ids = [...pendingIngest];
      pendingIngest.clear();
      for (const orderId of ids) {
        // Ingest notifies PosStore listeners — useFetchDeliveryOrders refreshes.
        void ingestRemoteOrderFromSurreal(dbRef.current, orderId);
      }
      void terminalSyncService.scheduleSynchronize();
    };

    const queueIngest = (orderId: string) => {
      pendingIngest.add(orderId);
      if (ingestTimer != null) return;
      ingestTimer = setTimeout(flushIngest, 300);
    };

    const runLiveQuery = async () => {
      try {
        const result = await dbRef.current.live(Tables.orders, async (action: string, row: any) => {
          if (!isMounted) return;

          if (action === "CREATE" || action === "UPDATE") {
            const orderId = row?.id != null ? String(row.id) : "";
            // CREATE: ingest (live payload may omit nested delivery).
            // UPDATE: only delivery tickets — skip if already local (own merge echo).
            if (!orderId) {
              void terminalSyncService.scheduleSynchronize();
              return;
            }
            if (action === "CREATE") {
              // Ingest skips orders already in Dexie (this till's creates).
              queueIngest(orderId);
              return;
            }
            const tags = Array.isArray(row?.tags) ? row.tags.map(String) : [];
            if (hasDeliveryLivePayload(row) || tags.includes("WhatsApp")) {
              queueIngest(orderId);
              return;
            }
          }

          void terminalSyncService.scheduleSynchronize();
        });

        if (isMounted) {
          querySubscription = result;
        }
      } catch (error) {
        // Offline / reconnect races — PosStore polling covers the gap.
        console.warn("Delivery live wake skipped:", error);
      }
    };

    void runLiveQuery();

    return () => {
      isMounted = false;
      if (ingestTimer != null) clearTimeout(ingestTimer);
      querySubscription?.kill().catch(() => undefined);
    };
  }, [canUseDeliveryOrders, isEffectivelyConnected]);

  const value: DeliveryOrdersProviderState = useMemo(
    () => ({
      deliveryOrders,
      selectedOrder,
      openOrderPopup,
      closeOrderPopup,
      isPopupOpen,
      refetchDeliveryOrders: fetchDeliveryOrders,
    }),
    [deliveryOrders, selectedOrder, openOrderPopup, closeOrderPopup, isPopupOpen, fetchDeliveryOrders]
  );

  return (
    <DeliveryOrdersContext.Provider value={value}>
      {children}
    </DeliveryOrdersContext.Provider>
  );
};
