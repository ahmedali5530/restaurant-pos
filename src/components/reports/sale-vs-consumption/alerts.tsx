import {useMemo, useState, type ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import {formatInventoryItemLabel} from "@/lib/inventory/item.label.ts";
import type {SaleVsConsumptionReportData} from "@/components/reports/sale-vs-consumption/types.ts";
import {cn} from "@/lib/utils.ts";

type AlertKind =
  | "missingRecipes"
  | "incompleteCosting"
  | "provisionalCosting"
  | "usageVariance"
  | "stockVariance"
  | "negativeStock"
  | "unusualWaste"
  | "missingPurchaseCost";

type AlertChip = {
  kind: AlertKind;
  count: number;
  tone: "warning" | "danger" | "info";
};

export const SaleVsConsumptionAlerts = ({
  data,
}: {
  data: SaleVsConsumptionReportData;
}) => {
  const {t} = useTranslation("reports");
  const [expanded, setExpanded] = useState<AlertKind | null>(null);

  const usageOutliers = useMemo(
    () => data.byItem.filter((row) => Math.abs(row.usageQtyVariance) >= 1).slice(0, 20),
    [data.byItem],
  );
  const stockOutliers = useMemo(
    () => data.byItem.filter((row) => Math.abs(row.stockQtyVariance) >= 1).slice(0, 20),
    [data.byItem],
  );
  const negativeStock = useMemo(
    () => data.byItem.filter((row) => row.actualClosingQty < 0).slice(0, 20),
    [data.byItem],
  );
  const missingCostItems = useMemo(
    () => data.byItem.filter((row) => row.hasMissingCost).slice(0, 20),
    [data.byItem],
  );
  const fallbackItems = useMemo(
    () =>
      data.byItem
        .filter((row) => row.consumedQty > 0 && row.periodUnitCostIsFallback)
        .slice(0, 20),
    [data.byItem],
  );
  const wasteShare =
    data.consumptionTotalPeriod > 0
      ? data.wasteTotal / data.consumptionTotalPeriod
      : 0;
  const unusualWaste = wasteShare >= 0.15 && data.wasteTotal > 0;

  const chips: AlertChip[] = [];
  if (data.missingRecipeCount > 0) {
    chips.push({kind: "missingRecipes", count: data.missingRecipeCount, tone: "warning"});
  }
  if (data.costingStatus === "incomplete") {
    chips.push({
      kind: "incompleteCosting",
      count: data.incompleteCostingItemCount || data.missingRecipeCount,
      tone: "danger",
    });
  } else if (data.costingStatus === "provisional") {
    chips.push({
      kind: "provisionalCosting",
      count: data.fallbackCostItemCount,
      tone: "warning",
    });
  }
  if (usageOutliers.length) {
    chips.push({kind: "usageVariance", count: usageOutliers.length, tone: "warning"});
  }
  if (stockOutliers.length) {
    chips.push({kind: "stockVariance", count: stockOutliers.length, tone: "info"});
  }
  if (negativeStock.length) {
    chips.push({kind: "negativeStock", count: negativeStock.length, tone: "danger"});
  }
  if (unusualWaste) {
    chips.push({kind: "unusualWaste", count: 1, tone: "warning"});
  }
  if (fallbackItems.length && data.costingStatus !== "provisional") {
    chips.push({
      kind: "missingPurchaseCost",
      count: fallbackItems.length,
      tone: "warning",
    });
  }

  if (!chips.length) return null;

  const toneClass = (tone: AlertChip["tone"]) => {
    if (tone === "danger") {
      return "border-danger-300 bg-danger-50 text-danger-800";
    }
    if (tone === "info") {
      return "border-info-300 bg-info-50 text-info-800";
    }
    return "border-warning-300 bg-warning-50 text-warning-800";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip.kind}
            type="button"
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium",
              toneClass(chip.tone),
              expanded === chip.kind && "ring-2 ring-offset-1 ring-primary",
            )}
            onClick={() =>
              setExpanded((prev) => (prev === chip.kind ? null : chip.kind))
            }
          >
            {t(`labels.saleVsAlerts.${chip.kind}`, {count: chip.count})}
          </button>
        ))}
      </div>

      {expanded === "missingRecipes" && (
        <AlertPanel title={t("labels.missingRecipesHelp")}>
          <SimpleTable
            headers={[t("columns.dish"), t("columns.qtySold"), t("columns.saleAmount")]}
            rows={data.missingRecipes.map((dish) => [
              dish.dishName,
              formatInventoryNumber(dish.qtySold),
              withInventoryCurrency(dish.saleAmount),
            ])}
          />
        </AlertPanel>
      )}

      {expanded === "incompleteCosting" && (
        <AlertPanel title={t("labels.incompleteCostingHelp")}>
          <SimpleTable
            headers={[t("columns.itemName"), t("columns.consumedQty")]}
            rows={missingCostItems.map((row) => [
              formatInventoryItemLabel(row.name, row.code),
              formatInventoryNumber(row.consumedQty),
            ])}
          />
        </AlertPanel>
      )}

      {expanded === "provisionalCosting" && (
        <AlertPanel title={t("labels.provisionalCostingHelp")}>
          <SimpleTable
            headers={[t("columns.itemName"), t("columns.averageUnitCost")]}
            rows={fallbackItems.map((row) => [
              formatInventoryItemLabel(row.name, row.code),
              withInventoryCurrency(row.averageUnitCost),
            ])}
          />
        </AlertPanel>
      )}

      {expanded === "usageVariance" && (
        <AlertPanel title={t("labels.usageVarianceHelp")}>
          <SimpleTable
            headers={[
              t("columns.itemName"),
              t("columns.issuedQty"),
              t("columns.consumedQty"),
              t("columns.usageQtyVariance"),
            ]}
            rows={usageOutliers.map((row) => [
              formatInventoryItemLabel(row.name, row.code),
              formatInventoryNumber(row.issuedQty),
              formatInventoryNumber(row.consumedQty),
              formatInventoryNumber(row.usageQtyVariance),
            ])}
          />
        </AlertPanel>
      )}

      {expanded === "stockVariance" && (
        <AlertPanel title={t("labels.stockVarianceHelpShort")}>
          <SimpleTable
            headers={[
              t("columns.itemName"),
              t("columns.expectedClosingQty"),
              t("columns.actualClosingQty"),
              t("columns.stockQtyVariance"),
            ]}
            rows={stockOutliers.map((row) => [
              formatInventoryItemLabel(row.name, row.code),
              formatInventoryNumber(row.expectedClosingQty),
              formatInventoryNumber(row.actualClosingQty),
              formatInventoryNumber(row.stockQtyVariance),
            ])}
          />
        </AlertPanel>
      )}

      {expanded === "negativeStock" && (
        <AlertPanel title={t("labels.negativeStockHelp")}>
          <SimpleTable
            headers={[t("columns.itemName"), t("columns.actualClosingQty")]}
            rows={negativeStock.map((row) => [
              formatInventoryItemLabel(row.name, row.code),
              formatInventoryNumber(row.actualClosingQty),
            ])}
          />
        </AlertPanel>
      )}

      {expanded === "unusualWaste" && (
        <AlertPanel title={t("labels.unusualWasteHelp", {
          percent: formatInventoryNumber(wasteShare * 100),
        })}>
          <p className="text-sm text-foreground">
            {t("labels.wasteTotal")}: {withInventoryCurrency(data.wasteTotal)}
          </p>
        </AlertPanel>
      )}

      {expanded === "missingPurchaseCost" && (
        <AlertPanel title={t("labels.periodUnitCostFallback")}>
          <SimpleTable
            headers={[t("columns.itemName"), t("columns.averageUnitCost")]}
            rows={fallbackItems.map((row) => [
              formatInventoryItemLabel(row.name, row.code),
              withInventoryCurrency(row.averageUnitCost),
            ])}
          />
        </AlertPanel>
      )}
    </div>
  );
};

const AlertPanel = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="rounded-lg border border-border bg-surface px-4 py-3">
    <p className="mb-3 text-xs text-muted">{title}</p>
    {children}
  </div>
);

const SimpleTable = ({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) => {
  if (!rows.length) {
    return <p className="text-xs text-muted">—</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-neutral-200">
        <thead>
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                className="py-2 pr-3 text-left text-xs font-semibold text-muted"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={cn(
                    "py-2 pr-3 text-sm text-foreground",
                    cellIndex > 0 && "text-right tabular-nums",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
