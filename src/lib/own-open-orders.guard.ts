import i18n from "@/lib/i18n.ts";
import { OrderStatus } from "@/api/model/order.ts";
import {
  DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS,
  SHOW_ONLY_OWN_OPEN_ORDERS_KEY,
  type ShowOnlyOwnOpenOrdersSettings,
} from "@/api/model/show_only_own_open_orders.ts";
import { getGlobalSetting } from "@/infrastructure/pos-store/catalog.ts";

/** Normalize order.user / session user refs for comparison (user:id vs bare id). */
export function normalizeOrderUserId(value: unknown): string {
  if (value == null || value === "") return "";
  if (typeof value === "object") {
    const obj = value as { id?: unknown; tb?: unknown };
    if (obj.tb != null && obj.id != null) {
      return `${String(obj.tb)}:${String(obj.id)}`;
    }
    if ("id" in obj) {
      return normalizeOrderUserId(obj.id);
    }
  }
  return String(value);
}

export function orderUsersMatch(a: unknown, b: unknown): boolean {
  const left = normalizeOrderUserId(a);
  const right = normalizeOrderUserId(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const bare = (id: string) => (id.includes(":") ? id.slice(id.indexOf(":") + 1) : id);
  return bare(left) === bare(right);
}

export function isOpenOrderStatus(status: unknown): boolean {
  return String(status) === OrderStatus["In Progress"];
}

/** Delivery tickets are shared floor work — any signed-in user may progress them. */
export function isDeliveryOpenOrder(
  order: { delivery?: unknown } | null | undefined,
): boolean {
  if (!order) return false;
  const delivery = (order as { delivery?: unknown }).delivery;
  if (delivery == null || delivery === "NONE" || delivery === "none") return false;
  if (Array.isArray(delivery)) return delivery.length > 0;
  if (typeof delivery === "object") return Object.keys(delivery as object).length > 0;
  return Boolean(delivery);
}

function orderTags(order: { tags?: unknown } | null | undefined): string[] {
  return Array.isArray(order?.tags) ? order.tags.map(String) : [];
}

/**
 * Shared remote tickets (delivery, WhatsApp takeaway, QR) have no cashier
 * `user`. Own-open-orders must not hide them from the floor.
 */
export function isSharedOpenOrder(
  order: { delivery?: unknown; tags?: unknown; user?: unknown } | null | undefined,
): boolean {
  if (!order) return false;
  if (isDeliveryOpenOrder(order)) return true;
  const tags = orderTags(order);
  if (tags.includes("WhatsApp") || tags.includes("QR Order") || tags.includes("Delivery")) {
    return true;
  }
  return order.user == null || order.user === "";
}

/**
 * When the global setting is on, open checks may only be used by order.user.
 * Closed/history checks are not restricted. Delivery / WhatsApp / QR tickets
 * are exempt — accept / rider / dispatch / payment is shared work.
 */
export function canAccessOpenOrder(
  order: { user?: unknown; status?: unknown; delivery?: unknown; tags?: unknown } | null | undefined,
  currentUserId: string | null | undefined,
  enabled: boolean,
): boolean {
  if (!enabled) return true;
  if (!order) return true;
  if (!isOpenOrderStatus(order.status)) return true;
  if (isSharedOpenOrder(order)) return true;
  if (!currentUserId) return false;
  return orderUsersMatch(order.user, currentUserId);
}

export function getOwnOpenOrderBlockedMessage(): string {
  return i18n.t("common:ownOpenOrders.notYours", {
    defaultValue: "This open order belongs to another user",
  });
}

export async function loadShowOnlyOwnOpenOrdersEnabledFromCatalog(): Promise<boolean> {
  try {
    const row = await getGlobalSetting(SHOW_ONLY_OWN_OPEN_ORDERS_KEY);
    const values = row?.values as ShowOnlyOwnOpenOrdersSettings | undefined;
    return Boolean(values?.enabled ?? DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS.enabled);
  } catch {
    return DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS.enabled;
  }
}
