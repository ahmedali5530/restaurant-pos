import {Fragment, useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {ReportsLayout} from "@/screens/partials/reports.layout.tsx";
import {useDB} from "@/api/db/db.ts";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import {formatInventoryItemLabel} from "@/lib/inventory/item.label.ts";
import {useShowInclusivePrices} from "@/hooks/useShowInclusivePrices.ts";
import {Button} from "@/components/common/input/button.tsx";
import {faDownload} from "@fortawesome/free-solid-svg-icons";
import {
  getSaleVsConsumptionReport,
  type SaleVsConsumptionItemRow,
} from "@/api/reports/inventory/consumption.ts";
import {cn} from "@/lib/utils.ts";

interface ReportFilters {
  startDate?: string | null;
  endDate?: string | null;
  locationId?: string | null;
  itemIds: string[];
}

const parseFilters = (): ReportFilters => {
  const params = new URLSearchParams(window.location.search);
  const parseMulti = (name: string) => {
    const list = [
      ...params.getAll(`${name}[]`),
      ...params.getAll(name),
    ].filter(Boolean);
    return list as string[];
  };

  return {
    startDate: params.get("start") || null,
    endDate: params.get("end") || null,
    locationId: params.get("location") || null,
    itemIds: parseMulti("items"),
  };
};

type ReportData = Awaited<ReturnType<typeof getSaleVsConsumptionReport>>;

const varianceClass = (value: number) => {
  if (value > 0) return "text-warning-600";
  if (value < 0) return "text-info-600";
  return "text-foreground";
};

const profitClass = (value: number) =>
  value >= 0 ? "text-success-600" : "text-danger-600";

const rowHighlightClass = (row: SaleVsConsumptionItemRow) => {
  const usageAbs = Math.abs(row.usageQtyVariance);
  const stockAbs = Math.abs(row.stockQtyVariance);
  if (usageAbs > 0 && stockAbs > 0 && (usageAbs >= 1 || stockAbs >= 1)) {
    return "bg-danger-50";
  }
  if (usageAbs >= 1) return "bg-warning-50";
  if (stockAbs >= 1) return "bg-info-50";
  return "";
};

const downloadCsv = (filename: string, rows: string[][]) => {
  const escape = (value: string) => {
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };
  const csv = rows.map((row) => row.map((cell) => escape(cell)).join(",")).join("\n");
  const blob = new Blob([csv], {type: "text/csv;charset=utf-8;"});
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const MetricTable = ({
  title,
  saleTotal,
  costLabel,
  costTotal,
  profit,
  profitPercent,
  t,
}: {
  title: string;
  saleTotal: number;
  costLabel: string;
  costTotal: number;
  profit: number;
  profitPercent: number;
  t: (key: string) => string;
}) => (
  <div className="overflow-hidden rounded-lg border border-border">
    <h3 className="bg-surface px-6 py-3 text-sm font-semibold text-foreground">
      {title}
    </h3>
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-neutral-200">
        <thead className="bg-surface">
          <tr>
            <th className="py-3 pl-6 pr-3 text-left text-xs font-semibold text-foreground">
              {t("columns.metric")}
            </th>
            <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">
              {t("columns.amount")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 bg-surface-elevated">
          <tr>
            <td className="py-3 pl-6 pr-3 text-sm font-medium text-foreground">
              {t("labels.saleTotal")}
            </td>
            <td className="py-3 px-3 text-right text-sm text-foreground">
              {withInventoryCurrency(saleTotal)}
            </td>
          </tr>
          <tr>
            <td className="py-3 pl-6 pr-3 text-sm font-medium text-foreground">
              {costLabel}
            </td>
            <td className="py-3 px-3 text-right text-sm text-foreground">
              {withInventoryCurrency(costTotal)}
            </td>
          </tr>
          <tr>
            <td className="py-3 pl-6 pr-3 text-sm font-medium text-foreground">
              {t("labels.estimatedProfit")}
            </td>
            <td className={cn("py-3 px-3 text-right text-sm font-semibold", profitClass(profit))}>
              {withInventoryCurrency(profit)}
            </td>
          </tr>
          <tr>
            <td className="py-3 pl-6 pr-3 text-sm font-medium text-foreground">
              {t("labels.profitPercent")}
            </td>
            <td className={cn("py-3 px-3 text-right text-sm font-semibold", profitClass(profitPercent))}>
              {formatInventoryNumber(profitPercent)}%
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
);

export const SaleVsConsumptionReport = () => {
  const {t} = useTranslation("reports");
  const db = useDB();
  const {enabled: showInclusive} = useShowInclusivePrices();
  const queryRef = useRef(db.query);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ReportData | null>(null);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [showMissingRecipes, setShowMissingRecipes] = useState(true);

  const filters = useMemo(parseFilters, []);
  const itemIdsKey = filters.itemIds.join(",");
  const subtitle = filters.startDate && filters.endDate
    ? `${filters.startDate} to ${filters.endDate}`
    : undefined;

  useEffect(() => {
    queryRef.current = db.query;
  }, [db]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const report = await getSaleVsConsumptionReport(
          {query: (...args) => queryRef.current(...args)},
          {
            startDate: filters.startDate ?? undefined,
            endDate: filters.endDate ?? undefined,
            locationId: filters.locationId ?? undefined,
            itemIds: filters.itemIds,
            showInclusive,
            includeDrilldown: true,
          },
        );

        setData(report);
      } catch (err) {
        console.error("Failed to load sale vs consumption report:", err);
        setError(err instanceof Error ? err.message : t("errors.unableToLoad"));
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, [
    filters.startDate,
    filters.endDate,
    filters.locationId,
    itemIdsKey,
    showInclusive,
    t,
  ]);

  const handleExportCsv = () => {
    if (!data) return;
    const headers = [
      t("columns.itemName"),
      t("columns.itemCode"),
      t("columns.uom"),
      t("columns.openingQty"),
      t("columns.purchasedQty"),
      t("columns.purchasedCost"),
      t("columns.periodUnitCost"),
      t("columns.averageUnitCost"),
      t("columns.issuedQty"),
      t("columns.issuedCost"),
      t("columns.consumedQty"),
      t("columns.consumedCostPeriod"),
      t("columns.consumedCostAvg"),
      t("columns.wasteQty"),
      t("columns.otherNetQty"),
      t("columns.expectedClosingQty"),
      t("columns.actualClosingQty"),
      t("columns.lastPhysicalCount"),
      t("columns.allocatedSale"),
      t("columns.marginPeriod"),
      t("columns.marginAvg"),
      t("columns.usageQtyVariance"),
      t("columns.usageCostVariance"),
      t("columns.stockQtyVariance"),
    ];

    const rows = data.byItem.map((row) => [
      row.name,
      row.code || "",
      row.uom || "",
      String(row.openingQty),
      String(row.purchasedQty),
      String(row.purchasedCost),
      row.periodUnitCost == null ? "" : String(row.periodUnitCost),
      String(row.averageUnitCost),
      String(row.issuedQty),
      String(row.issuedCost),
      String(row.consumedQty),
      String(row.consumedCostPeriod),
      String(row.consumedCostAvg),
      String(row.wasteQty),
      String(row.otherNetQty),
      String(row.expectedClosingQty),
      String(row.actualClosingQty),
      row.lastPhysicalCount == null ? "" : String(row.lastPhysicalCount),
      String(row.allocatedSale),
      String(row.marginPeriod),
      String(row.marginAvg),
      String(row.usageQtyVariance),
      String(row.usageCostVariance),
      String(row.stockQtyVariance),
    ]);

    downloadCsv("sale-vs-consumption.csv", [headers, ...rows]);
  };

  if (loading) {
    return (
      <ReportsLayout title={t("titles.saleVsConsumption")} subtitle={subtitle}>
        <div className="py-12 text-center text-muted">{t("loading.generic")}</div>
      </ReportsLayout>
    );
  }

  if (error) {
    return (
      <ReportsLayout title={t("titles.saleVsConsumption")} subtitle={subtitle}>
        <div className="py-12 text-center text-red-600">{t("errors.failedToLoad", {error})}</div>
      </ReportsLayout>
    );
  }

  if (!data) {
    return (
      <ReportsLayout title={t("titles.saleVsConsumption")} subtitle={subtitle}>
        <div className="py-12 text-center text-muted">{t("empty.noData")}</div>
      </ReportsLayout>
    );
  }

  return (
    <ReportsLayout
      title={t("titles.saleVsConsumption")}
      subtitle={subtitle}
      customActions={(
        <Button
          variant="primary"
          size="sm"
          icon={faDownload}
          onClick={handleExportCsv}
        >
          {t("actions.downloadCsv")}
        </Button>
      )}
    >
      <div className="space-y-8">
        {(data.missingRecipes?.length ?? 0) > 0 && (
          <div className="overflow-hidden rounded-lg border border-warning-300 bg-warning-50">
            <button
              type="button"
              className="flex w-full items-center justify-between px-6 py-3 text-left"
              onClick={() => setShowMissingRecipes((prev) => !prev)}
            >
              <span className="text-sm font-semibold text-warning-800">
                {t("labels.missingRecipesAlert").replace(
                  "{{count}}",
                  String(data.missingRecipes.length),
                )}
              </span>
              <span className="text-xs text-warning-700">
                {showMissingRecipes ? t("actions.collapse") : t("actions.expand")}
              </span>
            </button>
            {showMissingRecipes && (
              <div className="border-t border-warning-200 px-6 py-3">
                <p className="mb-3 text-xs text-warning-800">
                  {t("labels.missingRecipesHelp")}
                </p>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-warning-200">
                    <thead>
                      <tr>
                        <th className="py-2 pr-3 text-left text-xs font-semibold text-warning-900">
                          {t("columns.dish")}
                        </th>
                        <th className="py-2 px-3 text-right text-xs font-semibold text-warning-900">
                          {t("columns.qtySold")}
                        </th>
                        <th className="py-2 pl-3 text-right text-xs font-semibold text-warning-900">
                          {t("columns.saleAmount")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-warning-100">
                      {data.missingRecipes.map((dish) => (
                        <tr key={dish.dishId}>
                          <td className="py-2 pr-3 text-sm text-warning-900">{dish.dishName}</td>
                          <td className="py-2 px-3 text-right text-sm text-warning-900">
                            {formatInventoryNumber(dish.qtySold)}
                          </td>
                          <td className="py-2 pl-3 text-right text-sm text-warning-900">
                            {withInventoryCurrency(dish.saleAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricTable
            title={t("labels.saleVsConsumptionPeriod")}
            saleTotal={data.saleTotal}
            costLabel={t("labels.consumptionTotalPeriod")}
            costTotal={data.consumptionTotalPeriod}
            profit={data.consumptionProfitPeriod}
            profitPercent={data.consumptionProfitPercentPeriod}
            t={t}
          />
          <MetricTable
            title={t("labels.saleVsConsumptionAvg")}
            saleTotal={data.saleTotal}
            costLabel={t("labels.consumptionTotalAvg")}
            costTotal={data.consumptionTotalAvg}
            profit={data.consumptionProfitAvg}
            profitPercent={data.consumptionProfitPercentAvg}
            t={t}
          />
          <MetricTable
            title={t("labels.saleVsIssuance")}
            saleTotal={data.saleTotal}
            costLabel={t("labels.issuanceTotal")}
            costTotal={data.issuanceTotal}
            profit={data.issuanceProfit}
            profitPercent={data.issuanceProfitPercent}
            t={t}
          />
          <MetricTable
            title={t("labels.saleVsPurchase")}
            saleTotal={data.saleTotal}
            costLabel={t("labels.purchaseTotal")}
            costTotal={data.purchaseTotal}
            profit={data.purchaseProfit}
            profitPercent={data.purchaseProfitPercent}
            t={t}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-surface-elevated px-4 py-3">
            <div className="text-xs text-muted">{t("labels.purchasedTotalQty")}</div>
            <div className="text-lg font-semibold text-foreground">
              {formatInventoryNumber(data.purchasedTotalQty)}
            </div>
            <div className="text-xs text-muted">{withInventoryCurrency(data.purchaseTotal)}</div>
          </div>
          <div className="rounded-lg border border-border bg-surface-elevated px-4 py-3">
            <div className="text-xs text-muted">{t("labels.issuedTotalQty")}</div>
            <div className="text-lg font-semibold text-foreground">
              {formatInventoryNumber(data.issuedTotalQty)}
            </div>
            <div className="text-xs text-muted">{withInventoryCurrency(data.issuanceTotal)}</div>
          </div>
          <div className="rounded-lg border border-border bg-surface-elevated px-4 py-3">
            <div className="text-xs text-muted">{t("labels.consumedTotalQty")}</div>
            <div className="text-lg font-semibold text-foreground">
              {formatInventoryNumber(data.consumedTotalQty)}
            </div>
            <div className="text-xs text-muted">
              {t("labels.wasteTotal")}: {withInventoryCurrency(data.wasteTotal)}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-surface-elevated px-4 py-3">
            <div className="text-xs text-muted">{t("labels.stockQtyVarianceTotal")}</div>
            <div className={cn("text-lg font-semibold", varianceClass(data.stockQtyVarianceTotal))}>
              {formatInventoryNumber(data.stockQtyVarianceTotal)}
            </div>
            <div className={cn("text-xs", varianceClass(data.usageQtyVarianceTotal))}>
              {t("labels.usageQtyVarianceTotal")}: {formatInventoryNumber(data.usageQtyVarianceTotal)}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
          <h3 className="bg-surface px-6 py-3 text-sm font-semibold text-foreground">
            {t("labels.byItem")}
          </h3>
          <p className="border-b border-border bg-surface px-6 py-2 text-xs text-muted">
            {t("labels.stockFlowHelp")}
          </p>
          <p className="border-b border-border bg-surface px-6 py-2 text-xs text-muted">
            {t("labels.varianceLegend")}
          </p>
          {data.byItem.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted">{t("empty.noItemActivity")}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-neutral-200">
                <thead className="bg-surface">
                  <tr>
                    <th className="py-3 pl-6 pr-3 text-left text-xs font-semibold text-foreground">{t("columns.itemName")}</th>
                    <th className="py-3 px-3 text-left text-xs font-semibold text-foreground">{t("columns.uom")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.openingQty")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.purchasedQty")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.purchasedCost")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.periodUnitCost")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.issuedQty")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.issuedCost")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.consumedQty")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.consumedCostPeriod")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.consumedCostAvg")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.wasteOther")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.expectedClosingQty")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.actualClosingQty")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.allocatedSale")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.marginPeriod")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.marginAvg")}</th>
                    <th className="py-3 px-3 text-right text-xs font-semibold text-foreground">{t("columns.usageQtyVariance")}</th>
                    <th className="py-3 pr-6 pl-3 text-right text-xs font-semibold text-foreground">{t("columns.stockQtyVariance")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 bg-surface-elevated">
                  {data.byItem.map((row: SaleVsConsumptionItemRow) => {
                    const expanded = expandedItemId === row.itemId;
                    return (
                      <Fragment key={row.itemId}>
                        <tr
                          className={cn(
                            "cursor-pointer hover:bg-neutral-50",
                            rowHighlightClass(row),
                          )}
                          onClick={() =>
                            setExpandedItemId((prev) =>
                              prev === row.itemId ? null : row.itemId,
                            )
                          }
                        >
                          <td className="py-3 pl-6 pr-3 text-sm text-foreground">
                            <div className="flex flex-col gap-0.5">
                              <span>{formatInventoryItemLabel(row.name, row.code)}</span>
                              {row.lastPhysicalCount != null && (
                                <span className="text-xs text-muted">
                                  {`${t("columns.lastPhysicalCount")}: ${formatInventoryNumber(row.lastPhysicalCount)}`}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-sm text-muted">{row.uom || "—"}</td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.openingQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.purchasedQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {withInventoryCurrency(row.purchasedCost)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {row.periodUnitCost == null
                              ? (
                                <span className="text-muted" title={t("labels.periodUnitCostFallback")}>
                                  {withInventoryCurrency(row.averageUnitCost)}*
                                </span>
                              )
                              : withInventoryCurrency(row.periodUnitCost)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.issuedQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {withInventoryCurrency(row.issuedCost)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.consumedQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {withInventoryCurrency(row.consumedCostPeriod)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {withInventoryCurrency(row.consumedCostAvg)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.wasteQty + row.otherNetQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.expectedClosingQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {formatInventoryNumber(row.actualClosingQty)}
                          </td>
                          <td className="py-3 px-3 text-right text-sm text-foreground">
                            {withInventoryCurrency(row.allocatedSale)}
                          </td>
                          <td className={cn("py-3 px-3 text-right text-sm font-medium", profitClass(row.marginPeriod))}>
                            {withInventoryCurrency(row.marginPeriod)}
                          </td>
                          <td className={cn("py-3 px-3 text-right text-sm font-medium", profitClass(row.marginAvg))}>
                            {withInventoryCurrency(row.marginAvg)}
                          </td>
                          <td className={cn("py-3 px-3 text-right text-sm font-medium", varianceClass(row.usageQtyVariance))}>
                            {formatInventoryNumber(row.usageQtyVariance)}
                          </td>
                          <td className={cn("py-3 pr-6 pl-3 text-right text-sm font-medium", varianceClass(row.stockQtyVariance))}>
                            {formatInventoryNumber(row.stockQtyVariance)}
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="bg-neutral-50">
                            <td colSpan={19} className="px-6 py-4">
                              <div className="grid gap-6 lg:grid-cols-2">
                                <div>
                                  <h4 className="mb-2 text-sm font-semibold text-foreground">
                                    {t("labels.drivingDishes")}
                                  </h4>
                                  {(row.dishBreakdown?.length ?? 0) === 0 ? (
                                    <p className="text-xs text-muted">{t("empty.noDrivingDishes")}</p>
                                  ) : (
                                    <table className="min-w-full divide-y divide-neutral-200">
                                      <thead>
                                        <tr>
                                          <th className="py-2 pr-2 text-left text-xs font-semibold text-muted">
                                            {t("columns.dish")}
                                          </th>
                                          <th className="py-2 px-2 text-right text-xs font-semibold text-muted">
                                            {t("columns.qtySold")}
                                          </th>
                                          <th className="py-2 px-2 text-right text-xs font-semibold text-muted">
                                            {t("columns.ingredientQty")}
                                          </th>
                                          <th className="py-2 pl-2 text-right text-xs font-semibold text-muted">
                                            {t("columns.allocatedSale")}
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-neutral-100">
                                        {row.dishBreakdown?.map((dish) => (
                                          <tr key={dish.dishId}>
                                            <td className="py-2 pr-2 text-sm text-foreground">{dish.dishName}</td>
                                            <td className="py-2 px-2 text-right text-sm text-foreground">
                                              {formatInventoryNumber(dish.dishQtySold)}
                                            </td>
                                            <td className="py-2 px-2 text-right text-sm text-foreground">
                                              {formatInventoryNumber(dish.ingredientQty)}
                                            </td>
                                            <td className="py-2 pl-2 text-right text-sm text-foreground">
                                              {withInventoryCurrency(dish.allocatedSale)}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  )}
                                </div>
                                <div>
                                  <h4 className="mb-2 text-sm font-semibold text-foreground">
                                    {t("labels.periodMovements")}
                                  </h4>
                                  {(row.movements?.length ?? 0) === 0 ? (
                                    <p className="text-xs text-muted">{t("empty.noPeriodMovements")}</p>
                                  ) : (
                                    <table className="min-w-full divide-y divide-neutral-200">
                                      <thead>
                                        <tr>
                                          <th className="py-2 pr-2 text-left text-xs font-semibold text-muted">
                                            {t("columns.date")}
                                          </th>
                                          <th className="py-2 px-2 text-left text-xs font-semibold text-muted">
                                            {t("columns.type")}
                                          </th>
                                          <th className="py-2 px-2 text-right text-xs font-semibold text-muted">
                                            {t("columns.quantity")}
                                          </th>
                                          <th className="py-2 pl-2 text-right text-xs font-semibold text-muted">
                                            {t("columns.cost")}
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-neutral-100">
                                        {row.movements?.map((movement, index) => (
                                          <tr key={`${movement.referenceId}-${index}`}>
                                            <td className="py-2 pr-2 text-sm text-foreground">
                                              {movement.businessDate}
                                            </td>
                                            <td className="py-2 px-2 text-sm text-foreground">
                                              {movement.referenceType}
                                            </td>
                                            <td className="py-2 px-2 text-right text-sm text-foreground">
                                              {formatInventoryNumber(movement.quantity)}
                                            </td>
                                            <td className="py-2 pl-2 text-right text-sm text-foreground">
                                              {withInventoryCurrency(movement.totalCost)}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ReportsLayout>
  );
};
