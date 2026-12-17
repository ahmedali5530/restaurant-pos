import {StringRecordId} from "surrealdb";
import {Tables} from "@/api/db/tables.ts";
import type {Order} from "@/api/model/order.ts";
import {fetchPaidOrders, SALES_SUMMARY_FETCHES} from "@/api/reports/sales/fetch.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import {recordIdToString, recordToString} from "@/api/reports/shared/records.ts";
import type {DateRangeFilter, DbClient} from "@/api/reports/shared/types.ts";
import {getOrderItemDisplayUnitPrice} from "@/lib/order-item-display.ts";
import {calculateOrderNetSales} from "@/lib/order.ts";
import {toJsDate} from "@/lib/datetime.ts";
import {safeNumber} from "@/lib/utils.ts";
import {DateTime} from "luxon";
import {
  fetchLedgerMovements,
  fetchLedgerOpeningNets,
  type LedgerMovementRow,
} from "@/lib/inventory/ledger.service.ts";
import {toLocationRecordId} from "@/lib/inventory/location.service.ts";
import {toRecordId} from "@/lib/utils.ts";

export type RecipeConsumptionDishBreakdown = {
  dishId: string;
  dishName: string;
  dishQtySold: number;
  ingredientQty: number;
  allocatedSale: number;
};

export type MissingRecipeDish = {
  dishId: string;
  dishName: string;
  qtySold: number;
  saleAmount: number;
};

export type RecipeConsumptionItem = {
  id: string;
  name: string;
  code?: string;
  uom?: string;
  quantity: number;
  costAverage: number;
  costCurrent: number;
  saleAllocated: number;
  differenceAverage: number;
  differenceCurrent: number;
  /** Driving dishes for this ingredient (when includeDrilldown is true). */
  dishBreakdown?: RecipeConsumptionDishBreakdown[];
};

export type RecipeConsumptionOptions = DateRangeFilter & {
  dishIds?: string[];
  itemIds?: string[];
  limit?: number;
  /** When true, allocate sale price using inclusive display unit prices. */
  showInclusive?: boolean;
  /** When true, attach per-item dish breakdown and missing-recipe list. */
  includeDrilldown?: boolean;
};

export type RecipeConsumptionSummary = {
  orderCount: number;
  byItem: RecipeConsumptionItem[];
  totals: {
    quantity: number;
    saleAllocated: number;
    costAverage: number;
    costCurrent: number;
    differenceAverage: number;
    differenceCurrent: number;
  };
  missingRecipes?: MissingRecipeDish[];
};

type RecipeRow = {
  quantity?: number;
  cost?: number;
  item?: {
    id?: unknown;
    name?: string;
    code?: string;
    uom?: string;
    average_price?: number;
    price?: number;
  };
};

const normalizeKey = (id: unknown): string => {
  const str = recordIdToString(id) || String(id ?? "");
  const colon = str.lastIndexOf(":");
  return colon >= 0 ? str.slice(colon + 1) : str;
};

const loadRecipesByDish = async (
  db: DbClient,
  dishIds: string[],
): Promise<Map<string, RecipeRow[]>> => {
  const recipesMap = new Map<string, RecipeRow[]>();
  if (!dishIds.length) {
    return recipesMap;
  }

  await Promise.all(dishIds.map(async (dishId) => {
    try {
      const recipes = unwrapQueryResult<RecipeRow>(
        await db.query(
          `SELECT * FROM ${Tables.dishes_recipes} WHERE menu_item = $dishId FETCH item`,
          {dishId: new StringRecordId(dishId)},
        ),
      );
      if (recipes.length) {
        recipesMap.set(dishId, recipes);
      }
    } catch {
      // Skip dishes whose recipe fetch fails.
    }
  }));

  return recipesMap;
};

const collectDishIds = (orders: Order[], dishFilter: string[]): string[] => {
  const dishIds = new Set<string>();
  const filterSet = dishFilter.length ? new Set(dishFilter.map(normalizeKey)) : null;

  orders.forEach((order) => {
    order.items?.forEach((orderItem) => {
      if (!orderItem.item) {
        return;
      }
      const dishId = recordToString(orderItem.item);
      if (!dishId) {
        return;
      }
      if (filterSet && !filterSet.has(normalizeKey(dishId)) && !filterSet.has(dishId)) {
        return;
      }
      dishIds.add(dishId);
    });
  });

  return Array.from(dishIds);
};

/**
 * Theoretical consumption: recipe ingredient qty × sold (Paid) dish qty.
 * Does NOT use inventory issuance / ledger issues.
 */
export const getRecipeConsumptionSummary = async (
  db: DbClient,
  options: RecipeConsumptionOptions = {},
): Promise<RecipeConsumptionSummary> => {
  const {
    dishIds = [],
    itemIds = [],
    limit,
    showInclusive = false,
    includeDrilldown = false,
    ...dateRange
  } = options;

  const orders = await fetchPaidOrders(db, {
    ...dateRange,
    menuItemIds: dishIds,
    fetches: ["items", "items.item", "items.taxes", "items.tax_mode"],
  });

  const recipesMap = await loadRecipesByDish(db, collectDishIds(orders, dishIds));
  const itemFilter = itemIds.length
    ? new Set(itemIds.flatMap((id) => [id, normalizeKey(id)]))
    : null;

  const consumptionMap = new Map<string, RecipeConsumptionItem>();
  const dishBreakdownMaps = new Map<string, Map<string, RecipeConsumptionDishBreakdown>>();
  const missingRecipeMap = new Map<string, MissingRecipeDish>();

  orders.forEach((order) => {
    order.items?.forEach((orderItem) => {
      const dish = orderItem.item;
      if (!dish) {
        return;
      }

      const dishId = recordToString(dish);
      if (dishIds.length) {
        const allowed = dishIds.some(
          (id) => id === dishId || normalizeKey(id) === normalizeKey(dishId),
        );
        if (!allowed) {
          return;
        }
      }

      const orderItemQuantity = safeNumber(orderItem.quantity);
      const orderItemSalePrice =
        orderItemQuantity * getOrderItemDisplayUnitPrice(orderItem, showInclusive);
      const dishName =
        typeof dish === "object" && dish && "name" in dish
          ? String((dish as {name?: string}).name || "Unknown")
          : "Unknown";
      const recipes = recipesMap.get(dishId) || [];

      if (includeDrilldown && recipes.length === 0 && dishId) {
        const missingKey = normalizeKey(dishId);
        const existingMissing = missingRecipeMap.get(missingKey);
        if (existingMissing) {
          existingMissing.qtySold += orderItemQuantity;
          existingMissing.saleAmount += orderItemSalePrice;
        } else {
          missingRecipeMap.set(missingKey, {
            dishId,
            dishName,
            qtySold: orderItemQuantity,
            saleAmount: orderItemSalePrice,
          });
        }
      }

      let totalRecipeCost = 0;
      const recipeCosts = new Map<string, number>();
      recipes.forEach((recipe) => {
        const inventoryItem = recipe.item;
        if (!inventoryItem) {
          return;
        }
        const itemId = recordToString(inventoryItem);
        const itemCost = safeNumber(recipe.quantity) * safeNumber(recipe.cost);
        recipeCosts.set(itemId, itemCost);
        totalRecipeCost += itemCost;
      });

      recipes.forEach((recipe) => {
        const inventoryItem = recipe.item;
        if (!inventoryItem) {
          return;
        }
        const itemId = recordToString(inventoryItem);
        if (itemFilter && !itemFilter.has(itemId) && !itemFilter.has(normalizeKey(itemId))) {
          return;
        }

        const consumedQuantity = orderItemQuantity * safeNumber(recipe.quantity);
        const averagePrice = safeNumber(inventoryItem.average_price || 0);
        const currentPrice = safeNumber(inventoryItem.price || 0);
        const costAverage = consumedQuantity * averagePrice;
        const costCurrent = consumedQuantity * currentPrice;
        const recipeCost = recipeCosts.get(itemId) || 0;
        const allocatedSalePrice = totalRecipeCost > 0
          ? (orderItemSalePrice * recipeCost) / totalRecipeCost
          : 0;

        let row = consumptionMap.get(itemId);
        if (!row) {
          row = {
            id: itemId,
            name: inventoryItem.name || "Unknown",
            code: inventoryItem.code,
            uom: inventoryItem.uom,
            quantity: 0,
            costAverage: 0,
            costCurrent: 0,
            saleAllocated: 0,
            differenceAverage: 0,
            differenceCurrent: 0,
          };
          consumptionMap.set(itemId, row);
        }

        row.quantity += consumedQuantity;
        row.costAverage += costAverage;
        row.costCurrent += costCurrent;
        row.saleAllocated += allocatedSalePrice;

        if (includeDrilldown && dishId) {
          let dishMap = dishBreakdownMaps.get(itemId);
          if (!dishMap) {
            dishMap = new Map();
            dishBreakdownMaps.set(itemId, dishMap);
          }
          const dishKey = normalizeKey(dishId);
          const existingDish = dishMap.get(dishKey);
          if (existingDish) {
            existingDish.dishQtySold += orderItemQuantity;
            existingDish.ingredientQty += consumedQuantity;
            existingDish.allocatedSale += allocatedSalePrice;
          } else {
            dishMap.set(dishKey, {
              dishId,
              dishName,
              dishQtySold: orderItemQuantity,
              ingredientQty: consumedQuantity,
              allocatedSale: allocatedSalePrice,
            });
          }
        }
      });
    });
  });

  let byItem = Array.from(consumptionMap.values()).map((item) => {
    const dishBreakdown = includeDrilldown
      ? Array.from(dishBreakdownMaps.get(item.id)?.values() || []).sort(
        (a, b) => b.ingredientQty - a.ingredientQty,
      )
      : undefined;
    return {
      ...item,
      differenceAverage: item.saleAllocated - item.costAverage,
      differenceCurrent: item.saleAllocated - item.costCurrent,
      ...(dishBreakdown ? {dishBreakdown} : {}),
    };
  });

  byItem.sort((a, b) => {
    const qtyCmp = b.quantity - a.quantity;
    if (qtyCmp !== 0) return qtyCmp;
    return a.name.localeCompare(b.name);
  });
  if (limit != null && limit > 0) {
    byItem = byItem.slice(0, limit);
  }

  const totals = byItem.reduce(
    (acc, item) => {
      acc.quantity += item.quantity;
      acc.saleAllocated += item.saleAllocated;
      acc.costAverage += item.costAverage;
      acc.costCurrent += item.costCurrent;
      acc.differenceAverage += item.differenceAverage;
      acc.differenceCurrent += item.differenceCurrent;
      return acc;
    },
    {
      quantity: 0,
      saleAllocated: 0,
      costAverage: 0,
      costCurrent: 0,
      differenceAverage: 0,
      differenceCurrent: 0,
    },
  );

  return {
    orderCount: orders.length,
    byItem,
    totals,
    ...(includeDrilldown
      ? {
        missingRecipes: Array.from(missingRecipeMap.values()).sort((a, b) => {
          const qtyCmp = b.qtySold - a.qtySold;
          if (qtyCmp !== 0) return qtyCmp;
          return b.saleAmount - a.saleAmount;
        }),
      }
      : {}),
  };
};

/**
 * Daily (or weekly/hourly) recipe-based consumption qty from Paid orders.
 */
export const getRecipeConsumptionTimeSeries = async (
  db: DbClient,
  options: DateRangeFilter & {granularity?: "daily" | "weekly" | "hourly"},
) => {
  const granularity = options.granularity ?? "daily";
  const orders = await fetchPaidOrders(db, {
    startDate: options.startDate,
    endDate: options.endDate,
    fetches: ["items", "items.item"],
  });

  const recipesMap = await loadRecipesByDish(db, collectDishIds(orders, []));
  const buckets = new Map<string, number>();

  const bucketKey = (date: DateTime) => {
    if (granularity === "hourly") {
      return date.toFormat("yyyy-LL-dd HH:00");
    }
    if (granularity === "weekly") {
      return date.startOf("week").toISODate() ?? date.toISODate() ?? "";
    }
    return date.toISODate() ?? "";
  };

  orders.forEach((order) => {
    const jsDate = toJsDate(order.created_at as Parameters<typeof toJsDate>[0]);
    const key = bucketKey(DateTime.fromJSDate(jsDate));
    let dayQty = 0;

    order.items?.forEach((orderItem) => {
      const dish = orderItem.item;
      if (!dish) {
        return;
      }
      const dishId = recordToString(dish);
      const recipes = recipesMap.get(dishId) || [];
      const orderItemQuantity = safeNumber(orderItem.quantity);
      recipes.forEach((recipe) => {
        if (!recipe.item) {
          return;
        }
        dayQty += orderItemQuantity * safeNumber(recipe.quantity);
      });
    });

    buckets.set(key, (buckets.get(key) ?? 0) + dayQty);
  });

  return Array.from(buckets.entries())
    .map(([period, value]) => ({period, value}))
    .sort((a, b) => a.period.localeCompare(b.period));
};

/**
 * Actual stock issuance from ledger (issues + buffet consumption).
 * Distinct from theoretical recipe consumption.
 */
export const getIssuanceSummary = async (
  db: DbClient,
  options: DateRangeFilter & {limit?: number} = {},
) => {
  const limit = options.limit ?? 50;
  // business_date is yyyy-MM-dd; strip time from report filter date-times
  const toBiz = (value?: string) => {
    if (!value?.trim()) return undefined;
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
    return trimmed;
  };
  // Include reversals so we can detect and exclude voided originals.
  const movements = await fetchLedgerMovements(db as any, {
    from: toBiz(options.startDate),
    to: toBiz(options.endDate),
    referenceTypes: ["issue", "buffet_consumption"],
    excludeReversals: false,
  });

  // Build a set of original ledger row IDs that have been reversed (voided).
  const voidedOriginalIds = new Set<string>();
  movements.forEach((row) => {
    if (row.reversal_of) {
      voidedOriginalIds.add(row.reversal_of);
    }
  });

  // Exclude both reversal entries and the original rows they reverse.
  const activeMovements = movements.filter(
    (row) => !row.reversal_of && !voidedOriginalIds.has(row.id),
  );

  const items = unwrapQueryResult<{id: unknown; name?: string}>(
    await db.query(`SELECT id, name FROM ${Tables.inventory_items}`),
  );
  const itemMetaByKey = new Map<string, {id: string; name: string}>();
  items.forEach((item) => {
    const full = recordToString(item.id);
    const meta = {id: full, name: item.name ?? "Unknown"};
    itemMetaByKey.set(full, meta);
    itemMetaByKey.set(normalizeKey(full), meta);
  });

  const byItem = new Map<string, {itemId: string; name: string; quantity: number}>();
  activeMovements.forEach((row) => {
    const meta =
      itemMetaByKey.get(row.inventory_item)
      || itemMetaByKey.get(normalizeKey(row.inventory_item));
    const itemId = meta?.id || row.inventory_item;
    const name = meta?.name || "Unknown";
    const key = normalizeKey(itemId);
    const existing = byItem.get(key) || {itemId, name, quantity: 0};
    existing.quantity += Math.abs(safeNumber(row.quantity_change));
    byItem.set(key, existing);
  });

  return {
    type: "issue" as const,
    movementCount: activeMovements.length,
    byItem: Array.from(byItem.values()).sort((a, b) => b.quantity - a.quantity).slice(0, limit),
  };
};

export type SaleVsConsumptionMovementLine = {
  businessDate: string;
  referenceType: string;
  referenceId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  locationId?: string;
  locationName?: string;
  supplierName?: string;
};

export type SaleVsConsumptionDailyFlow = {
  date: string;
  purchasedQty: number;
  purchasedCost: number;
  consumedQty: number;
  consumedCostPeriod: number;
  wasteCost: number;
};

export type SaleVsConsumptionCostingStatus = "complete" | "provisional" | "incomplete";

export type SaleVsConsumptionItemRow = {
  itemId: string;
  name: string;
  code?: string;
  uom?: string;
  openingQty: number;
  purchasedQty: number;
  purchasedCost: number;
  availableQty: number;
  periodUnitCost: number | null;
  periodUnitCostIsFallback: boolean;
  averageUnitCost: number;
  issuedQty: number;
  issuedCost: number;
  consumedQty: number;
  /** @deprecated use consumedCostPeriod — kept for AI/report backward compatibility */
  consumedCost: number;
  consumedCostPeriod: number;
  consumedCostAvg: number;
  wasteQty: number;
  wasteCost: number;
  otherNetQty: number;
  expectedClosingQty: number;
  actualClosingQty: number;
  openingValueAvg: number;
  openingValuePeriod: number;
  closingValueAvg: number;
  closingValuePeriod: number;
  remainingStockValue: number;
  hasMissingCost: boolean;
  lastPhysicalCount: number | null;
  allocatedSale: number;
  marginPeriod: number;
  marginAvg: number;
  /** @deprecated use usageQtyVariance */
  qtyVariance: number;
  /** @deprecated use usageCostVariance */
  costVariance: number;
  usageQtyVariance: number;
  usageCostVariance: number;
  stockQtyVariance: number;
  dishBreakdown?: RecipeConsumptionDishBreakdown[];
  movements?: SaleVsConsumptionMovementLine[];
};

export type SaleVsConsumptionOptions = DateRangeFilter & {
  limit?: number;
  locationId?: string;
  itemIds?: string[];
  showInclusive?: boolean;
  includeDrilldown?: boolean;
};

type StockFlowAgg = {
  itemId: string;
  name: string;
  code?: string;
  uom?: string;
  averageUnitCost: number;
  openingQty: number;
  purchasedQty: number;
  purchasedCost: number;
  issuedQty: number;
  issuedCost: number;
  wasteQty: number;
  wasteCost: number;
  otherNetQty: number;
  periodLedgerNet: number;
  consumedQty: number;
  allocatedSale: number;
  lastPhysicalCount: number | null;
  dishBreakdown?: RecipeConsumptionDishBreakdown[];
  movements: SaleVsConsumptionMovementLine[];
};

const OTHER_LEDGER_TYPES = new Set([
  "purchase_return",
  "issue_return",
  "transfer_in",
  "transfer_out",
  "production_input",
  "production_output",
  "adjustment",
]);

const toBizDate = (value?: string | null): string | undefined => {
  if (!value?.trim()) return undefined;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  return trimmed;
};

const movementCost = (row: LedgerMovementRow): number => {
  if (row.total_cost != null && Number.isFinite(row.total_cost)) {
    return Math.abs(safeNumber(row.total_cost));
  }
  return Math.abs(safeNumber(row.quantity_change)) * safeNumber(row.unit_cost);
};

const ensureAgg = (
  target: Map<string, StockFlowAgg>,
  itemId: string,
  seed?: Partial<StockFlowAgg>,
): StockFlowAgg => {
  const key = normalizeKey(itemId);
  let row = target.get(key);
  if (!row) {
    row = {
      itemId,
      name: seed?.name || "Unknown",
      code: seed?.code,
      uom: seed?.uom,
      averageUnitCost: seed?.averageUnitCost ?? 0,
      openingQty: 0,
      purchasedQty: 0,
      purchasedCost: 0,
      issuedQty: 0,
      issuedCost: 0,
      wasteQty: 0,
      wasteCost: 0,
      otherNetQty: 0,
      periodLedgerNet: 0,
      consumedQty: 0,
      allocatedSale: 0,
      lastPhysicalCount: null,
      movements: [],
    };
    target.set(key, row);
  } else {
    if (!row.code && seed?.code) row.code = seed.code;
    if (!row.uom && seed?.uom) row.uom = seed.uom;
    if (!row.averageUnitCost && seed?.averageUnitCost) {
      row.averageUnitCost = seed.averageUnitCost;
    }
    if (row.name === "Unknown" && seed?.name) row.name = seed.name;
  }
  return row;
};

const filterActiveLedgerMovements = (movements: LedgerMovementRow[]): LedgerMovementRow[] => {
  const voidedOriginalIds = new Set<string>();
  movements.forEach((row) => {
    if (row.reversal_of) {
      voidedOriginalIds.add(row.reversal_of);
    }
  });
  return movements.filter(
    (row) => !row.reversal_of && !voidedOriginalIds.has(row.id),
  );
};

const fetchLatestPhysicalCounts = async (
  db: DbClient,
  options: {endBiz?: string; locationId?: string; itemIds?: string[]},
): Promise<Map<string, number>> => {
  const result = new Map<string, number>();
  // Physical counts are location-scoped; skip when viewing all locations.
  if (!options.endBiz || !options.locationId) return result;

  const conditions = [
    "status = 'verified'",
    "superseded_by = NONE",
    "business_date <= $endBiz",
    "location = $location",
  ];
  const params: Record<string, unknown> = {
    endBiz: options.endBiz,
    location: toLocationRecordId(
      recordIdToString(options.locationId) || options.locationId,
    ),
  };

  const reconciliations = unwrapQueryResult<{id?: unknown}>(
    await db.query(
      `SELECT id FROM ${Tables.kitchen_reconciliations}
       WHERE ${conditions.join(" AND ")}
       ORDER BY business_date DESC, revision DESC
       LIMIT 1`,
      params,
    ),
  );

  const reconciliationId = reconciliations[0]?.id;
  if (!reconciliationId) return result;

  const itemFilter = options.itemIds?.length
    ? new Set(options.itemIds.flatMap((id) => [id, normalizeKey(id)]))
    : null;

  const lines = unwrapQueryResult<{
    item?: unknown;
    physical_count?: number | null;
  }>(
    await db.query(
      `SELECT item, physical_count FROM ${Tables.kitchen_reconciliation_items}
       WHERE reconciliation = $reconciliation
       FETCH item`,
      {reconciliation: toRecordId(recordIdToString(reconciliationId) || String(reconciliationId))},
    ),
  );

  lines.forEach((line) => {
    if (line.physical_count == null) return;
    const itemId = recordToString(line.item);
    if (!itemId) return;
    if (
      itemFilter
      && !itemFilter.has(itemId)
      && !itemFilter.has(normalizeKey(itemId))
    ) {
      return;
    }
    result.set(itemId, safeNumber(line.physical_count));
    result.set(normalizeKey(itemId), safeNumber(line.physical_count));
  });

  return result;
};

/**
 * Sale vs Consumption stock-flow report:
 * Opening → Purchased → Issued → Consumed (recipe) → Waste/Other → Closing + dual costing.
 */
export const getSaleVsConsumptionReport = async (
  db: DbClient,
  options: SaleVsConsumptionOptions = {},
) => {
  const {
    limit,
    locationId,
    itemIds = [],
    showInclusive = false,
    includeDrilldown = true,
    ...dateRange
  } = options;

  const startBiz = toBizDate(dateRange.startDate);
  const endBiz = toBizDate(dateRange.endDate);

  const [orders, consumption, openingNets, periodMovementsRaw, physicalCounts] =
    await Promise.all([
      fetchPaidOrders(db, {
        ...dateRange,
        fetches: SALES_SUMMARY_FETCHES,
      }),
      getRecipeConsumptionSummary(db, {
        ...dateRange,
        itemIds,
        showInclusive,
        includeDrilldown,
      }),
      startBiz
        ? fetchLedgerOpeningNets(db as any, {
          beforeDate: startBiz,
          locationId,
          itemIds: itemIds.length ? itemIds : undefined,
        })
        : Promise.resolve(new Map<string, number>()),
      fetchLedgerMovements(db as any, {
        from: startBiz,
        to: endBiz,
        locationId,
        itemIds: itemIds.length ? itemIds : undefined,
        excludeReversals: false,
      }),
      fetchLatestPhysicalCounts(db, {
        endBiz,
        locationId,
        itemIds: itemIds.length ? itemIds : undefined,
      }),
    ]);

  const periodMovements = filterActiveLedgerMovements(periodMovementsRaw);
  const saleTotal = orders.reduce((sum, order) => sum + calculateOrderNetSales(order), 0);

  const byKey = new Map<string, StockFlowAgg>();

  openingNets.forEach((net, itemId) => {
    const row = ensureAgg(byKey, itemId);
    row.openingQty = safeNumber(net);
  });

  const dailyFlowMap = new Map<string, SaleVsConsumptionDailyFlow>();
  const ensureDaily = (date: string): SaleVsConsumptionDailyFlow => {
    const key = date || "unknown";
    let row = dailyFlowMap.get(key);
    if (!row) {
      row = {
        date: key,
        purchasedQty: 0,
        purchasedCost: 0,
        consumedQty: 0,
        consumedCostPeriod: 0,
        wasteCost: 0,
      };
      dailyFlowMap.set(key, row);
    }
    return row;
  };

  const locationIds = new Set<string>();
  const purchaseRefIds = new Set<string>();

  periodMovements.forEach((movement) => {
    const itemId = movement.inventory_item;
    if (!itemId) return;
    const row = ensureAgg(byKey, itemId);
    const qtyChange = safeNumber(movement.quantity_change);
    const absQty = Math.abs(qtyChange);
    const cost = movementCost(movement);
    row.periodLedgerNet += qtyChange;

    if (movement.inventory_location) {
      locationIds.add(movement.inventory_location);
    }
    if (movement.reference_type === "purchase" && movement.reference_id) {
      purchaseRefIds.add(movement.reference_id);
    }

    if (movement.reference_type === "purchase") {
      row.purchasedQty += absQty;
      row.purchasedCost += cost;
      const day = ensureDaily(movement.business_date);
      day.purchasedQty += absQty;
      day.purchasedCost += cost;
    } else if (
      movement.reference_type === "issue"
      || movement.reference_type === "buffet_consumption"
    ) {
      row.issuedQty += absQty;
      row.issuedCost += cost;
    } else if (movement.reference_type === "waste") {
      row.wasteQty += absQty;
      row.wasteCost += cost;
      ensureDaily(movement.business_date).wasteCost += cost;
    } else if (OTHER_LEDGER_TYPES.has(movement.reference_type)) {
      row.otherNetQty += qtyChange;
    }

    if (includeDrilldown) {
      row.movements.push({
        businessDate: movement.business_date,
        referenceType: movement.reference_type,
        referenceId: movement.reference_id,
        quantity: absQty,
        unitCost: safeNumber(movement.unit_cost),
        totalCost: cost,
        locationId: movement.inventory_location || undefined,
      });
    }
  });

  consumption.byItem.forEach((item) => {
    const avgUnit = item.quantity > 0 ? item.costAverage / item.quantity : 0;
    const row = ensureAgg(byKey, item.id, {
      name: item.name,
      code: item.code,
      uom: item.uom,
      averageUnitCost: avgUnit,
    });
    row.consumedQty += item.quantity;
    row.allocatedSale += item.saleAllocated;
    if (includeDrilldown && item.dishBreakdown) {
      row.dishBreakdown = item.dishBreakdown;
    }
  });

  // Enrich missing catalog metadata for ledger-only items.
  const missingMetaIds = Array.from(byKey.values())
    .filter((row) => row.name === "Unknown" || !row.averageUnitCost)
    .map((row) => row.itemId);
  if (missingMetaIds.length) {
    try {
      const metaRows = unwrapQueryResult<{
        id?: unknown;
        name?: string;
        code?: string;
        uom?: string;
        average_price?: number;
      }>(
        await db.query(
          `SELECT id, name, code, uom, average_price FROM ${Tables.inventory_items}
           WHERE id INSIDE $ids`,
          {ids: missingMetaIds.map((id) => toRecordId(id))},
        ),
      );
      metaRows.forEach((meta) => {
        const itemId = recordToString(meta.id);
        if (!itemId) return;
        const row = byKey.get(normalizeKey(itemId));
        if (!row) return;
        if (row.name === "Unknown" && meta.name) row.name = meta.name;
        if (!row.code && meta.code) row.code = meta.code;
        if (!row.uom && meta.uom) row.uom = meta.uom;
        if (!row.averageUnitCost && meta.average_price != null) {
          row.averageUnitCost = safeNumber(meta.average_price);
        }
      });
    } catch {
      // Metadata enrichment is best-effort.
    }
  }

  physicalCounts.forEach((count, itemId) => {
    const row = byKey.get(normalizeKey(itemId));
    if (row) row.lastPhysicalCount = count;
  });

  // Enrich location names + purchase suppliers for drill-down.
  const locationNameById = new Map<string, string>();
  const supplierByPurchaseId = new Map<string, string>();
  if (includeDrilldown && (locationIds.size || purchaseRefIds.size)) {
    try {
      if (locationIds.size) {
        const locRows = unwrapQueryResult<{id?: unknown; name?: string}>(
          await db.query(
            `SELECT id, name FROM ${Tables.inventory_locations} WHERE id INSIDE $ids`,
            {ids: Array.from(locationIds).map((id) => toLocationRecordId(id))},
          ),
        );
        locRows.forEach((loc) => {
          const id = recordToString(loc.id);
          if (id && loc.name) {
            locationNameById.set(id, loc.name);
            locationNameById.set(normalizeKey(id), loc.name);
          }
        });
      }
      if (purchaseRefIds.size) {
        const purchaseRows = unwrapQueryResult<{
          id?: unknown;
          supplier?: {name?: string} | string | null;
        }>(
          await db.query(
            `SELECT id, supplier FROM ${Tables.inventory_purchases}
             WHERE id INSIDE $ids
             FETCH supplier`,
            {
              ids: Array.from(purchaseRefIds).map((id) => toRecordId(id)),
            },
          ),
        );
        purchaseRows.forEach((purchase) => {
          const id = recordToString(purchase.id);
          if (!id) return;
          const supplier = purchase.supplier;
          const name =
            typeof supplier === "object" && supplier && "name" in supplier
              ? String(supplier.name || "")
              : "";
          if (name) {
            supplierByPurchaseId.set(id, name);
            supplierByPurchaseId.set(normalizeKey(id), name);
          }
        });
      }
    } catch {
      // Enrichment is best-effort.
    }
  }

  let byItem: SaleVsConsumptionItemRow[] = Array.from(byKey.values())
    .filter((row) => {
      if (!itemIds.length) return true;
      return itemIds.some(
        (id) => id === row.itemId || normalizeKey(id) === normalizeKey(row.itemId),
      );
    })
    .map((row) => {
      const periodUnitCost =
        row.purchasedQty > 0 ? row.purchasedCost / row.purchasedQty : null;
      const periodUnitCostIsFallback = periodUnitCost == null;
      const effectivePeriodUnit = periodUnitCost ?? row.averageUnitCost;
      const consumedCostPeriod = row.consumedQty * effectivePeriodUnit;
      const consumedCostAvg = row.consumedQty * row.averageUnitCost;
      const availableQty = row.openingQty + row.purchasedQty;
      const expectedClosingQty =
        row.openingQty
        + row.purchasedQty
        - row.consumedQty
        - row.wasteQty
        + row.otherNetQty;
      const actualClosingQty = row.openingQty + row.periodLedgerNet;
      const usageQtyVariance = row.issuedQty - row.consumedQty;
      const usageCostVariance = row.issuedCost - consumedCostPeriod;
      const stockQtyVariance = actualClosingQty - expectedClosingQty;
      const hasMissingCost =
        (row.consumedQty > 0 || row.openingQty !== 0 || actualClosingQty !== 0)
        && !(effectivePeriodUnit > 0);

      const movements = includeDrilldown
        ? row.movements
          .map((movement) => ({
            ...movement,
            locationName:
              (movement.locationId
                && (locationNameById.get(movement.locationId)
                  || locationNameById.get(normalizeKey(movement.locationId))))
              || undefined,
            supplierName:
              movement.referenceType === "purchase"
                ? (
                  supplierByPurchaseId.get(movement.referenceId)
                  || supplierByPurchaseId.get(normalizeKey(movement.referenceId))
                  || undefined
                )
                : undefined,
          }))
          .sort((a, b) => a.businessDate.localeCompare(b.businessDate))
        : undefined;

      return {
        itemId: row.itemId,
        name: row.name,
        code: row.code,
        uom: row.uom,
        openingQty: row.openingQty,
        purchasedQty: row.purchasedQty,
        purchasedCost: row.purchasedCost,
        availableQty,
        periodUnitCost,
        periodUnitCostIsFallback,
        averageUnitCost: row.averageUnitCost,
        issuedQty: row.issuedQty,
        issuedCost: row.issuedCost,
        consumedQty: row.consumedQty,
        consumedCost: consumedCostPeriod,
        consumedCostPeriod,
        consumedCostAvg,
        wasteQty: row.wasteQty,
        wasteCost: row.wasteCost,
        otherNetQty: row.otherNetQty,
        expectedClosingQty,
        actualClosingQty,
        openingValueAvg: row.openingQty * row.averageUnitCost,
        openingValuePeriod: row.openingQty * effectivePeriodUnit,
        closingValueAvg: actualClosingQty * row.averageUnitCost,
        closingValuePeriod: actualClosingQty * effectivePeriodUnit,
        remainingStockValue: actualClosingQty * effectivePeriodUnit,
        hasMissingCost,
        lastPhysicalCount: row.lastPhysicalCount,
        allocatedSale: row.allocatedSale,
        marginPeriod: row.allocatedSale - consumedCostPeriod,
        marginAvg: row.allocatedSale - consumedCostAvg,
        qtyVariance: usageQtyVariance,
        costVariance: usageCostVariance,
        usageQtyVariance,
        usageCostVariance,
        stockQtyVariance,
        ...(includeDrilldown
          ? {
            dishBreakdown: row.dishBreakdown,
            movements,
          }
          : {}),
      };
    });

  byItem.sort((a, b) => {
    const qtyCmp = b.consumedQty - a.consumedQty;
    if (qtyCmp !== 0) return qtyCmp;
    const varCmp = Math.abs(b.usageQtyVariance) - Math.abs(a.usageQtyVariance);
    if (varCmp !== 0) return varCmp;
    return a.name.localeCompare(b.name);
  });

  // Daily consumed qty/cost for charts (period unit from aggregated byItem).
  const periodUnitByItem = new Map(
    byItem.map((row) => [
      normalizeKey(row.itemId),
      row.periodUnitCost ?? row.averageUnitCost,
    ]),
  );
  const recipesForDaily = await loadRecipesByDish(
    db,
    collectDishIds(orders, []),
  );
  orders.forEach((order) => {
    const jsDate = toJsDate(order.created_at as Parameters<typeof toJsDate>[0]);
    const dateKey = DateTime.fromJSDate(jsDate).toISODate() ?? "";
    if (!dateKey) return;
    const day = ensureDaily(dateKey);
    order.items?.forEach((orderItem) => {
      const dish = orderItem.item;
      if (!dish) return;
      const dishId = recordToString(dish);
      const recipes = recipesForDaily.get(dishId) || [];
      const orderItemQuantity = safeNumber(orderItem.quantity);
      recipes.forEach((recipe) => {
        if (!recipe.item) return;
        const itemId = recordToString(recipe.item);
        if (
          itemIds.length
          && !itemIds.some(
            (id) => id === itemId || normalizeKey(id) === normalizeKey(itemId),
          )
        ) {
          return;
        }
        const qty = orderItemQuantity * safeNumber(recipe.quantity);
        const unit = periodUnitByItem.get(normalizeKey(itemId)) ?? 0;
        day.consumedQty += qty;
        day.consumedCostPeriod += qty * unit;
      });
    });
  });

  if (limit != null && limit > 0) {
    byItem = byItem.slice(0, limit);
  }

  const consumptionTotalPeriod = byItem.reduce(
    (sum, row) => sum + row.consumedCostPeriod,
    0,
  );
  const consumptionTotalAvg = byItem.reduce(
    (sum, row) => sum + row.consumedCostAvg,
    0,
  );
  const consumptionTotal = consumptionTotalPeriod;
  const issuanceTotal = byItem.reduce((sum, row) => sum + row.issuedCost, 0);
  const purchaseTotal = byItem.reduce((sum, row) => sum + row.purchasedCost, 0);
  const wasteTotal = byItem.reduce((sum, row) => sum + row.wasteCost, 0);
  const allocatedSaleTotal = byItem.reduce((sum, row) => sum + row.allocatedSale, 0);
  const openingValueAvg = byItem.reduce((sum, row) => sum + row.openingValueAvg, 0);
  const openingValuePeriod = byItem.reduce(
    (sum, row) => sum + row.openingValuePeriod,
    0,
  );
  const closingValueAvg = byItem.reduce((sum, row) => sum + row.closingValueAvg, 0);
  const closingValuePeriod = byItem.reduce(
    (sum, row) => sum + row.closingValuePeriod,
    0,
  );
  const remainingStockValue = byItem.reduce(
    (sum, row) => sum + row.remainingStockValue,
    0,
  );

  const missingRecipes = consumption.missingRecipes ?? [];
  const missingRecipeCount = missingRecipes.length;
  const incompleteCostingItemCount = byItem.filter((row) => row.hasMissingCost).length;
  const fallbackCostItemCount = byItem.filter(
    (row) => row.consumedQty > 0 && row.periodUnitCostIsFallback,
  ).length;
  const consumedItems = byItem.filter((row) => row.consumedQty > 0).length;
  const fallbackShare =
    consumedItems > 0 ? fallbackCostItemCount / consumedItems : 0;

  let costingStatus: SaleVsConsumptionCostingStatus = "complete";
  if (missingRecipeCount > 0 || incompleteCostingItemCount > 0) {
    costingStatus = "incomplete";
  } else if (fallbackShare >= 0.25) {
    costingStatus = "provisional";
  }

  const consumptionProfitPeriod =
    costingStatus === "incomplete" && consumptionTotalPeriod <= 0 && saleTotal > 0
      ? null
      : saleTotal - consumptionTotalPeriod;
  const consumptionProfitAvg =
    costingStatus === "incomplete" && consumptionTotalAvg <= 0 && saleTotal > 0
      ? null
      : saleTotal - consumptionTotalAvg;
  const consumptionProfit = consumptionProfitPeriod;
  const issuanceProfit = saleTotal - issuanceTotal;
  const purchaseProfit = saleTotal - purchaseTotal;

  const foodCostPercentPeriod =
    saleTotal > 0 && costingStatus !== "incomplete"
      ? (consumptionTotalPeriod / saleTotal) * 100
      : null;
  const foodCostPercentAvg =
    saleTotal > 0 && costingStatus !== "incomplete"
      ? (consumptionTotalAvg / saleTotal) * 100
      : null;

  const profitPercent = (profit: number | null) => {
    if (profit == null || saleTotal <= 0 || costingStatus === "incomplete") {
      return null;
    }
    return (profit / saleTotal) * 100;
  };

  const dailyFlow = Array.from(dailyFlowMap.values())
    .filter((row) => row.date !== "unknown")
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    saleTotal,
    consumptionTotal,
    consumptionTotalPeriod,
    consumptionTotalAvg,
    consumptionProfit,
    consumptionProfitPeriod,
    consumptionProfitAvg,
    consumptionProfitPercent: profitPercent(consumptionProfitPeriod) ?? 0,
    consumptionProfitPercentPeriod: profitPercent(consumptionProfitPeriod),
    consumptionProfitPercentAvg: profitPercent(consumptionProfitAvg),
    foodCostPercentPeriod,
    foodCostPercentAvg,
    costingStatus,
    costingMethod: "period_purchase_unit_vs_catalog_average" as const,
    missingRecipeCount,
    incompleteCostingItemCount,
    fallbackCostItemCount,
    issuanceTotal,
    issuanceProfit,
    issuanceProfitPercent: saleTotal > 0 ? (issuanceProfit / saleTotal) * 100 : 0,
    purchaseTotal,
    purchaseProfit,
    purchaseProfitPercent: saleTotal > 0 ? (purchaseProfit / saleTotal) * 100 : 0,
    wasteTotal,
    allocatedSaleTotal,
    openingValueAvg,
    openingValuePeriod,
    closingValueAvg,
    closingValuePeriod,
    remainingStockValue,
    openingTotalQty: byItem.reduce((sum, row) => sum + row.openingQty, 0),
    purchasedTotalQty: byItem.reduce((sum, row) => sum + row.purchasedQty, 0),
    availableTotalQty: byItem.reduce((sum, row) => sum + row.availableQty, 0),
    issuedTotalQty: byItem.reduce((sum, row) => sum + row.issuedQty, 0),
    consumedTotalQty: byItem.reduce((sum, row) => sum + row.consumedQty, 0),
    wasteTotalQty: byItem.reduce((sum, row) => sum + row.wasteQty, 0),
    expectedClosingTotalQty: byItem.reduce(
      (sum, row) => sum + row.expectedClosingQty,
      0,
    ),
    actualClosingTotalQty: byItem.reduce(
      (sum, row) => sum + row.actualClosingQty,
      0,
    ),
    usageQtyVarianceTotal: byItem.reduce(
      (sum, row) => sum + row.usageQtyVariance,
      0,
    ),
    stockQtyVarianceTotal: byItem.reduce(
      (sum, row) => sum + row.stockQtyVariance,
      0,
    ),
    dailyFlow,
    byItem,
    missingRecipes,
    orderCount: orders.length,
  };
};
