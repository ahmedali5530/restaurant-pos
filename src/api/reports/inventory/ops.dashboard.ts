import {DateTime} from "luxon";
import {Tables} from "@/api/db/tables.ts";
import {
  getIssuanceVsConsumption,
  getNeededForToday,
  getRunoutForecast,
  type IssuanceVsConsumptionRow,
  type NeededTodayRow,
  type RunoutForecastRow,
} from "@/api/reports/inventory/dashboard.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import {recordIdToString, recordToString} from "@/api/reports/shared/records.ts";
import type {DbClient} from "@/api/reports/shared/types.ts";
import type {InventoryItem} from "@/api/model/inventory_item.ts";
import type {InventoryLocation} from "@/api/model/inventory_location.ts";
import {fetchInventorySettings, isInventoryLedgerEnabled} from "@/lib/inventory/settings.ts";
import {fetchLedgerNetsByStore} from "@/lib/inventory/ledger.service.ts";
import {getAppTimezone, toJsDate} from "@/lib/datetime.ts";
import {safeNumber, toRecordId} from "@/lib/utils.ts";
import {fetchNetQuantity, getReorderLevelForStore} from "@/utils/inventory.ts";
import {roundInventory} from "@/lib/inventory/rounding.ts";

export const normalizeInventoryKey = (id: unknown): string => {
  const str = recordIdToString(id) || recordToString(id) || String(id ?? "");
  const colon = str.lastIndexOf(":");
  return colon >= 0 ? str.slice(colon + 1) : str;
};

const unitCostOf = (item?: {average_price?: number; price?: number}): number => {
  const avg = safeNumber(item?.average_price);
  if (avg > 0) return avg;
  return safeNumber(item?.price);
};

const todayBiz = () => DateTime.now().setZone(getAppTimezone()).toISODate() ?? "";

export type InventoryOpsWindow = "today" | "7d";

export type InventoryOpsStockCell = {
  quantity: number;
  reorderLevel: number;
  belowReorder: boolean;
  value: number;
};

export type InventoryOpsItemRow = InventoryItem & {
  stockByLocation: Record<string, InventoryOpsStockCell>;
  totalQuantity: number;
  totalValue: number;
};

export type InventoryOpsAttention = {
  id: string;
  severity: "critical" | "warning" | "pending";
  kind:
    | "below_reorder"
    | "negative"
    | "out_of_stock"
    | "purchase_order"
    | "reconciliation"
    | "expiry"
    | "expired";
  title: string;
  detail: string;
  href: string;
  itemId?: string;
  locationId?: string;
  quantity?: number;
  reorderLevel?: number;
};

export type InventoryOpsConsumptionRow = {
  id: string;
  createdAt: string;
  businessDate: string;
  type: string;
  itemId: string;
  itemName: string;
  itemCode?: string;
  locationId: string;
  locationName: string;
  quantity: number;
  cost: number;
};

export type InventoryOpsTopConsumed = {
  itemId: string;
  name: string;
  code?: string;
  quantity: number;
  cost: number;
};

export type InventoryOpsSnapshot = {
  asOf: string;
  ledgerEnabled: boolean;
  expiryTracking: boolean;
  locations: InventoryLocation[];
  allLocations: InventoryLocation[];
  items: InventoryOpsItemRow[];
  trackedItems: number;
  stockValue: number;
  belowReorderCount: number;
  outOfStockCount: number;
  negativeCount: number;
  attention: InventoryOpsAttention[];
  onHandByItem: Map<string, number>;
  maxReorderByItem: Map<string, number>;
  itemMetaByKey: Map<string, {id: string; name: string; code?: string; uom?: string; unitCost: number}>;
};

export type InventoryOpsMovements = {
  from: string;
  to: string;
  consumedQty: number;
  consumedCost: number;
  wasteQty: number;
  purchaseValue: number;
  transferQty: number;
  latest: InventoryOpsConsumptionRow[];
  topConsumed: InventoryOpsTopConsumed[];
};

export type InventoryOpsInsights = {
  neededToday: NeededTodayRow[];
  shortCount: number;
  runout: RunoutForecastRow[];
  variance: IssuanceVsConsumptionRow[];
};

const CONSUMPTION_TYPES = new Set(["issue", "buffet_consumption", "waste"]);

const queryRows = async <T>(db: DbClient, sql: string, params?: Record<string, unknown>): Promise<T[]> => {
  const result = await db.query(sql, params);
  return unwrapQueryResult<T>(result);
};

const loadLegacyNets = async (
  db: DbClient,
  items: InventoryItem[],
  locations: InventoryLocation[],
): Promise<Array<{itemId: string; locationId: string; net: number}>> => {
  const rows: Array<{itemId: string; locationId: string; net: number}> = [];
  const chunkSize = 20;
  const pairs: Array<{itemId: string; locationId: string}> = [];
  for (const item of items) {
    for (const location of locations) {
      pairs.push({itemId: recordToString(item.id), locationId: recordToString(location.id)});
    }
  }
  for (let i = 0; i < pairs.length; i += chunkSize) {
    const chunk = pairs.slice(i, i + chunkSize);
    const nets = await Promise.all(
      chunk.map(async (pair) => ({
        ...pair,
        net: await fetchNetQuantity(db as any, pair.itemId, pair.locationId),
      })),
    );
    rows.push(...nets);
  }
  return rows;
};

export const loadInventoryOpsSnapshot = async (
  db: DbClient,
  options: {locationId?: string} = {},
): Promise<InventoryOpsSnapshot> => {
  const settings = await fetchInventorySettings(db as any);
  const ledgerEnabled = Boolean(settings.inventory_ledger_enabled);
  const [items, locations] = await Promise.all([
    queryRows<InventoryItem>(
      db,
      `SELECT * FROM ${Tables.inventory_items} WHERE deleted_at = none FETCH category, suppliers`,
    ),
    queryRows<InventoryLocation>(
      db,
      `SELECT * FROM ${Tables.inventory_locations} WHERE is_active = true`,
    ),
  ]);

  const visibleLocations = options.locationId
    ? locations.filter((location) => normalizeInventoryKey(location.id) === normalizeInventoryKey(options.locationId))
    : locations;

  const nets = ledgerEnabled
    ? await fetchLedgerNetsByStore(db as any)
    : await loadLegacyNets(db, items, visibleLocations);

  const netMap = new Map<string, number>();
  nets.forEach((row) => {
    netMap.set(
      `${normalizeInventoryKey(row.itemId)}|${normalizeInventoryKey(row.locationId)}`,
      roundInventory(row.net),
    );
  });

  const onHandByItem = new Map<string, number>();
  const maxReorderByItem = new Map<string, number>();
  const itemMetaByKey = new Map<string, {id: string; name: string; code?: string; uom?: string; unitCost: number}>();
  let stockValue = 0;
  let belowReorderCount = 0;
  let outOfStockCount = 0;
  let negativeCount = 0;
  const attention: InventoryOpsAttention[] = [];

  const itemRows: InventoryOpsItemRow[] = items.map((item) => {
    const itemId = recordToString(item.id);
    const itemKey = normalizeInventoryKey(itemId);
    const unitCost = unitCostOf(item);
    itemMetaByKey.set(itemKey, {
      id: itemId,
      name: item.name,
      code: item.code,
      uom: item.uom,
      unitCost,
    });

    const stockByLocation: Record<string, InventoryOpsStockCell> = {};
    let totalQuantity = 0;
    let totalValue = 0;
    let itemOnHand = 0;

    visibleLocations.forEach((location) => {
      const locationId = recordToString(location.id);
      const locationKey = normalizeInventoryKey(locationId);
      const quantity = netMap.get(`${itemKey}|${locationKey}`) ?? 0;
      const reorderLevel = getReorderLevelForStore(item, locationId);
      const belowReorder = reorderLevel > 0 && quantity < reorderLevel;
      const value = quantity * unitCost;
      stockByLocation[locationKey] = {quantity, reorderLevel, belowReorder, value};
      totalQuantity += quantity;
      totalValue += value;
      itemOnHand += quantity;
      stockValue += value;
      if (belowReorder) {
        belowReorderCount += 1;
        attention.push({
          id: `below:${itemKey}:${locationKey}`,
          severity: quantity <= 0 ? "critical" : "warning",
          kind: quantity <= 0 ? "out_of_stock" : "below_reorder",
          title: item.name,
          detail: `${location.name}: ${quantity} / ${reorderLevel} ${item.uom ?? ""}`.trim(),
          href: "/inventory/items",
          itemId,
          locationId,
          quantity,
          reorderLevel,
        });
      }
      if (quantity < 0) {
        negativeCount += 1;
        attention.push({
          id: `neg:${itemKey}:${locationKey}`,
          severity: "critical",
          kind: "negative",
          title: item.name,
          detail: `${location.name}: ${quantity} ${item.uom ?? ""}`.trim(),
          href: "/inventory/adjustments",
          itemId,
          locationId,
          quantity,
        });
      }
      if (reorderLevel > 0) {
        maxReorderByItem.set(itemKey, Math.max(maxReorderByItem.get(itemKey) || 0, reorderLevel));
      }
    });

    onHandByItem.set(itemKey, itemOnHand);
    if (itemOnHand <= 0) outOfStockCount += 1;

    return {
      ...item,
      stockByLocation,
      totalQuantity: roundInventory(totalQuantity),
      totalValue,
    };
  });

  attention.sort((a, b) => {
    const rank = {critical: 0, warning: 1, pending: 2};
    return rank[a.severity] - rank[b.severity];
  });

  return {
    asOf: DateTime.now().setZone(getAppTimezone()).toISO() ?? todayBiz(),
    ledgerEnabled,
    expiryTracking: Boolean(settings.enableExpiryTracking),
    locations: visibleLocations,
    allLocations: locations,
    items: itemRows,
    trackedItems: items.length,
    stockValue,
    belowReorderCount,
    outOfStockCount,
    negativeCount,
    attention: attention.slice(0, 40),
    onHandByItem,
    maxReorderByItem,
    itemMetaByKey,
  };
};

const movementName = (value: unknown, fallback = "Unknown") => {
  if (value && typeof value === "object" && "name" in (value as any)) {
    return String((value as any).name || fallback);
  }
  return fallback;
};

export const resolveOpsWindow = (window: InventoryOpsWindow) => {
  const end = DateTime.now().setZone(getAppTimezone());
  const start = window === "7d" ? end.minus({days: 6}).startOf("day") : end.startOf("day");
  return {
    from: start.toISODate() ?? todayBiz(),
    to: end.toISODate() ?? todayBiz(),
  };
};

export const loadInventoryOpsMovements = async (
  db: DbClient,
  options: {window?: InventoryOpsWindow; locationId?: string} = {},
): Promise<InventoryOpsMovements> => {
  const window = options.window ?? "today";
  const {from, to} = resolveOpsWindow(window);
  const ledgerEnabled = await isInventoryLedgerEnabled(db as any);

  if (!ledgerEnabled) {
    return {
      from,
      to,
      consumedQty: 0,
      consumedCost: 0,
      wasteQty: 0,
      purchaseValue: 0,
      transferQty: 0,
      latest: [],
      topConsumed: [],
    };
  }

  const conditions = ["business_date >= $from", "business_date <= $to"];
  const params: Record<string, unknown> = {from, to};
  if (options.locationId) {
    conditions.push("inventory_location = $location");
    const locationId = options.locationId.includes(":")
      ? options.locationId
      : `${Tables.inventory_locations}:${options.locationId}`;
    params.location = toRecordId(locationId);
  }

  const rows = await queryRows<any>(
    db,
    `SELECT id, business_date, created_at, inventory_item, inventory_location,
            quantity_change, total_cost, reference_type, reversal_of
     FROM ${Tables.inventory_ledger}
     WHERE ${conditions.join(" AND ")}
     FETCH inventory_item, inventory_location`,
  );

  const voided = new Set<string>();
  rows.forEach((row) => {
    if (row.reversal_of) {
      voided.add(recordIdToString(row.reversal_of) || String(row.reversal_of));
    }
  });

  const active = rows.filter((row) => {
    if (row.reversal_of) return false;
    const id = recordIdToString(row.id) || String(row.id);
    return !voided.has(id);
  });

  let consumedQty = 0;
  let consumedCost = 0;
  let wasteQty = 0;
  let purchaseValue = 0;
  let transferQty = 0;
  const topMap = new Map<string, InventoryOpsTopConsumed>();

  active.forEach((row) => {
    const type = String(row.reference_type ?? "");
    const qty = Math.abs(safeNumber(row.quantity_change));
    const cost = Math.abs(safeNumber(row.total_cost));
    if (CONSUMPTION_TYPES.has(type)) {
      consumedQty += qty;
      consumedCost += cost;
      const itemId = recordToString(row.inventory_item?.id ?? row.inventory_item);
      const key = normalizeInventoryKey(itemId);
      const existing = topMap.get(key) || {
        itemId,
        name: movementName(row.inventory_item),
        code: row.inventory_item?.code,
        quantity: 0,
        cost: 0,
      };
      existing.quantity += qty;
      existing.cost += cost;
      topMap.set(key, existing);
    }
    if (type === "waste") wasteQty += qty;
    if (type === "purchase") purchaseValue += cost;
    if (type === "transfer_in" || type === "transfer_out") transferQty += qty;
  });

  const latest = active
    .filter((row) => CONSUMPTION_TYPES.has(String(row.reference_type ?? "")))
    .sort((a, b) => {
      const aTime = toJsDate(a.created_at)?.getTime?.() ?? 0;
      const bTime = toJsDate(b.created_at)?.getTime?.() ?? 0;
      return bTime - aTime;
    })
    .slice(0, 20)
    .map((row) => ({
      id: recordToString(row.id),
      createdAt: String(row.created_at ?? ""),
      businessDate: String(row.business_date ?? ""),
      type: String(row.reference_type ?? ""),
      itemId: recordToString(row.inventory_item?.id ?? row.inventory_item),
      itemName: movementName(row.inventory_item),
      itemCode: row.inventory_item?.code,
      locationId: recordToString(row.inventory_location?.id ?? row.inventory_location),
      locationName: movementName(row.inventory_location, "—"),
      quantity: Math.abs(safeNumber(row.quantity_change)),
      cost: Math.abs(safeNumber(row.total_cost)),
    }));

  return {
    from,
    to,
    consumedQty: roundInventory(consumedQty),
    consumedCost,
    wasteQty: roundInventory(wasteQty),
    purchaseValue,
    transferQty: roundInventory(transferQty),
    latest,
    topConsumed: Array.from(topMap.values())
      .sort((a, b) => b.cost - a.cost || b.quantity - a.quantity)
      .slice(0, 8),
  };
};

export const loadInventoryOpsWorkflow = async (
  db: DbClient,
  snapshot: InventoryOpsSnapshot,
  options: {locationId?: string} = {},
): Promise<InventoryOpsAttention[]> => {
  const attention: InventoryOpsAttention[] = [];

  const purchaseOrders = await queryRows<any>(
    db,
    `SELECT * FROM ${Tables.inventory_purchase_orders}
     WHERE status INSIDE $statuses
     ORDER BY created_at DESC
     LIMIT 12
     FETCH supplier`,
    {statuses: ["Draft", "Pending Approval", "Approved"]},
  );

  purchaseOrders.forEach((po) => {
    attention.push({
      id: `po:${recordToString(po.id)}`,
      severity: po.status === "Approved" ? "warning" : "pending",
      kind: "purchase_order",
      title: `PO #${po.po_number ?? ""}`.trim(),
      detail: `${po.status}${po.supplier?.name ? ` · ${po.supplier.name}` : ""}`,
      href: "/inventory/purchase-orders",
    });
  });

  const recConditions = ["status = 'draft'", "superseded_by = NONE"];
  const recParams: Record<string, unknown> = {};
  if (options.locationId) {
    recConditions.push("location = $location");
    recParams.location = toRecordId(
      options.locationId.includes(":")
        ? options.locationId
        : `${Tables.inventory_locations}:${options.locationId}`,
    );
  }
  const recs = await queryRows<any>(
    db,
    `SELECT * FROM ${Tables.kitchen_reconciliations}
     WHERE ${recConditions.join(" AND ")}
     ORDER BY business_date DESC
     LIMIT 12
     FETCH location`,
    recParams,
  );
  recs.forEach((rec) => {
    attention.push({
      id: `recon:${recordToString(rec.id)}`,
      severity: "pending",
      kind: "reconciliation",
      title: rec.location?.name || rec.business_date,
      detail: rec.location?.name ? rec.business_date : "",
      href: "/inventory/kitchen-reconciliation",
    });
  });

  if (snapshot.expiryTracking && snapshot.ledgerEnabled) {
    const today = todayBiz();
    const soon = DateTime.fromISO(today, {zone: getAppTimezone()}).plus({days: 7}).toISODate() ?? today;
    const lots = await queryRows<any>(
      db,
      `SELECT inventory_item, inventory_location, expiry_date, batch_code,
              math::sum(quantity_change) AS remaining
       FROM ${Tables.inventory_ledger}
       WHERE expiry_date != NONE
       GROUP BY inventory_item, inventory_location, expiry_date, batch_code`,
    );
    lots.forEach((lot) => {
      const remaining = safeNumber(lot.remaining);
      if (remaining <= 0) return;
      const expiry = String(lot.expiry_date ?? "").slice(0, 10);
      if (!expiry) return;
      if (options.locationId && normalizeInventoryKey(lot.inventory_location) !== normalizeInventoryKey(options.locationId)) {
        return;
      }
      const expired = expiry < today;
      const nearing = expiry <= soon;
      if (!expired && !nearing) return;
      const itemKey = normalizeInventoryKey(lot.inventory_item);
      const meta = snapshot.itemMetaByKey.get(itemKey);
      attention.push({
        id: `exp:${itemKey}:${expiry}:${lot.batch_code ?? ""}`,
        severity: expired ? "critical" : "warning",
        kind: expired ? "expired" : "expiry",
        title: meta?.name || "Item",
        detail: `${remaining} · ${expiry}`,
        href: "/inventory/wastes",
        itemId: meta?.id,
        quantity: remaining,
      });
    });
  }

  return attention;
};

export const loadInventoryOpsInsights = async (
  db: DbClient,
  snapshot: InventoryOpsSnapshot,
  window: InventoryOpsWindow = "today",
): Promise<InventoryOpsInsights> => {
  const {from, to} = resolveOpsWindow(window);
  const startDate = from;
  const endDate = to;
  const [needed, runout, variance] = await Promise.all([
    getNeededForToday(db, snapshot.onHandByItem, snapshot.itemMetaByKey, {startDate, endDate}),
    getRunoutForecast(db, snapshot.onHandByItem, snapshot.maxReorderByItem, snapshot.itemMetaByKey, {startDate, endDate}),
    getIssuanceVsConsumption(db, {startDate, endDate, limit: 12}),
  ]);

  return {
    neededToday: needed.rows.filter((row) => row.shortfall > 0).slice(0, 8),
    shortCount: needed.shortCount,
    runout: runout.rows.filter((row) => (row.daysOfCover ?? 99) <= 7).slice(0, 8),
    variance: variance.rows.filter((row) => Math.abs(row.variance) > 0.001).slice(0, 8),
  };
};
