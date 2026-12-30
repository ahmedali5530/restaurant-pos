/**
 * User-scoped open-order access (Settings → show only own open orders).
 * Independent of terminal ownership (`owner_terminal_id` / NOT_OWNER).
 * Session user + setting flag are mirrored from the UI so cashier mutations
 * can enforce sync without reading jotai inside Dexie transactions.
 */
import { PosStoreError, type OrderRecord } from "./types.ts";
import {
  canAccessOpenOrder,
  isSharedOpenOrder,
  normalizeOrderUserId,
} from "@/lib/own-open-orders.guard.ts";

let sessionUserId: string | null = null;
let ownOpenOrdersEnabled = false;

export function setPosStoreSessionUser(userId: string | null | undefined): void {
  sessionUserId = userId ? normalizeOrderUserId(userId) : null;
}

export function setOwnOpenOrdersEnabledCache(enabled: boolean): void {
  ownOpenOrdersEnabled = Boolean(enabled);
}

export function getPosStoreSessionUser(): string | null {
  return sessionUserId;
}

export function getOwnOpenOrdersEnabledCache(): boolean {
  return ownOpenOrdersEnabled;
}

/**
 * Hard gate for cashier mutations on In Progress orders when the global
 * setting is enabled. Delivery tickets are exempt (any user may attach rider /
 * dispatch / pay). Does not run for kitchen stage ops (they never call this).
 */
export function assertOwnOpenOrderAccess(
  order: Pick<OrderRecord, "user" | "status"> & { delivery?: unknown; tags?: unknown },
): void {
  if (!ownOpenOrdersEnabled) return;
  if (isSharedOpenOrder(order)) return;
  if (canAccessOpenOrder(order, sessionUserId, true)) return;
  throw new PosStoreError(
    "NOT_ORDER_USER",
    "This open order belongs to another user",
  );
}
