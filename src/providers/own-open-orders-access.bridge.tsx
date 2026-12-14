import { useEffect } from "react";
import { useAtomValue } from "jotai";
import { appPage } from "@/store/jotai.ts";
import { useShowOnlyOwnOpenOrders } from "@/hooks/useShowOnlyOwnOpenOrders.ts";
import {
  setOwnOpenOrdersEnabledCache,
  setPosStoreSessionUser,
} from "@/infrastructure/pos-store/own-open-orders-access.ts";
import { loadShowOnlyOwnOpenOrdersEnabledFromCatalog } from "@/lib/own-open-orders.guard.ts";

/**
 * Mirrors logged-in user + global "own open orders" setting into PosStore
 * so cashier mutations can enforce access without reading React state.
 */
export function OwnOpenOrdersAccessBridge() {
  const page = useAtomValue(appPage);
  const { enabled } = useShowOnlyOwnOpenOrders();

  useEffect(() => {
    setPosStoreSessionUser(page?.user?.id != null ? String(page.user.id) : null);
  }, [page?.user?.id]);

  useEffect(() => {
    setOwnOpenOrdersEnabledCache(enabled);
  }, [enabled]);

  // Catalog mirror (all tills after sync); refreshes after local PosStore writes.
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      void loadShowOnlyOwnOpenOrdersEnabledFromCatalog().then((catalogEnabled) => {
        if (!cancelled) {
          setOwnOpenOrdersEnabledCache(catalogEnabled);
        }
      });
    };
    refresh();
    window.addEventListener("posr-posstore-write", refresh);
    window.addEventListener("posr-operational-orders-updated", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("posr-posstore-write", refresh);
      window.removeEventListener("posr-operational-orders-updated", refresh);
    };
  }, []);

  return null;
}
