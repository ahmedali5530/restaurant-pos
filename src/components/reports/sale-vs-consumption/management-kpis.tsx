import {useTranslation} from "react-i18next";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import type {SaleVsConsumptionReportData} from "@/components/reports/sale-vs-consumption/types.ts";
import {
  kpiValueClass,
  profitClass,
  sectionCardClass,
} from "@/components/reports/sale-vs-consumption/format.ts";
import {cn} from "@/lib/utils.ts";

const Kpi = ({
  label,
  value,
  hint,
  valueClassName,
}: {
  label: string;
  value: string;
  hint?: string;
  valueClassName?: string;
}) => (
  <div className={cn(sectionCardClass, "px-4 py-3")}>
    <div className="text-xs font-medium text-muted">{label}</div>
    <div className={cn(kpiValueClass, "mt-1", valueClassName)}>{value}</div>
    {hint ? <div className="mt-1 text-xs text-muted">{hint}</div> : null}
  </div>
);

export const SaleVsConsumptionManagementKpis = ({
  data,
}: {
  data: SaleVsConsumptionReportData;
}) => {
  const {t} = useTranslation("reports");
  const incomplete = data.costingStatus === "incomplete";
  const provisional = data.costingStatus !== "complete";

  const profitLabel = incomplete
    ? t("labels.incompleteCosting")
    : provisional
      ? t("labels.provisionalProfit")
      : t("labels.estimatedProfit");

  const formatProfit = (value: number | null) => {
    if (value == null || incomplete) return "—";
    return withInventoryCurrency(value);
  };

  const formatPercent = (value: number | null) => {
    if (value == null || incomplete) return "—";
    return `${formatInventoryNumber(value)}%`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-medium text-foreground">
          {t("labels.costingMethodBadge")}
        </span>
        <span>{t("labels.purchasesAreInflowsNote")}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label={t("labels.saleTotal")}
          value={withInventoryCurrency(data.saleTotal)}
          hint={t("labels.orderCountHint", {count: data.orderCount})}
        />
        <Kpi
          label={t("labels.purchaseTotalInflow")}
          value={withInventoryCurrency(data.purchaseTotal)}
          hint={t("labels.purchasedTotalQtyHint", {
            qty: formatInventoryNumber(data.purchasedTotalQty),
          })}
        />
        <Kpi
          label={t("labels.issuanceTotal")}
          value={withInventoryCurrency(data.issuanceTotal)}
          hint={t("labels.issuedTotalQtyHint", {
            qty: formatInventoryNumber(data.issuedTotalQty),
          })}
        />
        <Kpi
          label={t("labels.consumptionTotalPeriod")}
          value={withInventoryCurrency(data.consumptionTotalPeriod)}
          hint={t("labels.consumptionAvgHint", {
            amount: withInventoryCurrency(data.consumptionTotalAvg),
          })}
        />
        <Kpi
          label={t("labels.wasteTotal")}
          value={withInventoryCurrency(data.wasteTotal)}
          hint={t("labels.wasteTotalQtyHint", {
            qty: formatInventoryNumber(data.wasteTotalQty),
          })}
        />
        <Kpi
          label={t("labels.openingInventoryValue")}
          value={withInventoryCurrency(data.openingValuePeriod)}
          hint={t("labels.openingAvgHint", {
            amount: withInventoryCurrency(data.openingValueAvg),
          })}
        />
        <Kpi
          label={t("labels.closingInventoryValue")}
          value={withInventoryCurrency(data.closingValuePeriod)}
          hint={t("labels.remainingStockValueHint", {
            amount: withInventoryCurrency(data.remainingStockValue),
          })}
        />
        <Kpi
          label={profitLabel}
          value={formatProfit(data.consumptionProfitPeriod)}
          valueClassName={profitClass(data.consumptionProfitPeriod)}
          hint={`${t("labels.foodCostPercent")}: ${formatPercent(data.foodCostPercentPeriod)}`}
        />
      </div>
    </div>
  );
};
