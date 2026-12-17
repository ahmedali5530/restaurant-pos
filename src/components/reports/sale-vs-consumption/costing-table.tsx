import {Fragment, useState} from "react";
import {useTranslation} from "react-i18next";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import {formatInventoryItemLabel} from "@/lib/inventory/item.label.ts";
import type {SaleVsConsumptionItemRow} from "@/api/reports/inventory/consumption.ts";
import type {SaleVsConsumptionReportData} from "@/components/reports/sale-vs-consumption/types.ts";
import {SaleVsConsumptionItemExpand} from "@/components/reports/sale-vs-consumption/item-expand.tsx";
import {
  profitClass,
  rowHighlightClass,
  sectionCardClass,
  varianceClass,
} from "@/components/reports/sale-vs-consumption/format.ts";
import {cn} from "@/lib/utils.ts";

export const SaleVsConsumptionCostingPanel = ({
  data,
}: {
  data: SaleVsConsumptionReportData;
}) => {
  const {t} = useTranslation("reports");
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const incompleteItems = data.byItem.filter((row) => row.hasMissingCost);

  return (
    <div className="space-y-4">
      <div className={sectionCardClass}>
        <div className="border-b border-border bg-surface px-4 py-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t("labels.costingMethodsTitle")}
          </h3>
        </div>
        <div className="space-y-2 px-4 py-3 text-sm text-foreground">
          <p>{t("labels.costingMethodsHelp")}</p>
          <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
            {t("labels.fifoNotSupported")}
          </p>
          <p className="text-xs text-muted">
            {t("labels.costingStatusLabel")}:{" "}
            <span className="font-medium text-foreground">
              {t(`labels.costingStatus.${data.costingStatus}`)}
            </span>
          </p>
        </div>
      </div>

      {incompleteItems.length > 0 && (
        <div className="rounded-lg border border-warning-300 bg-warning-50 px-4 py-3">
          <h4 className="text-sm font-semibold text-warning-900">
            {t("labels.incompleteCostingList")}
          </h4>
          <ul className="mt-2 space-y-1 text-sm text-warning-900">
            {incompleteItems.slice(0, 15).map((row) => (
              <li key={row.itemId}>
                {formatInventoryItemLabel(row.name, row.code)} —{" "}
                {t("columns.consumedQty")}: {formatInventoryNumber(row.consumedQty)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={sectionCardClass}>
        <div className="border-b border-border bg-surface px-4 py-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t("labels.dualCostComparison")}
          </h3>
          <p className="mt-1 text-xs text-muted">{t("labels.varianceLegend")}</p>
        </div>

        {data.byItem.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted">
            {t("empty.noItemActivity")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-neutral-200">
              <thead className="bg-surface">
                <tr>
                  <th className="py-2 pl-4 pr-2 text-left text-xs font-semibold text-foreground">
                    {t("columns.itemName")}
                  </th>
                  <th className="py-2 px-2 text-right text-xs font-semibold text-foreground">
                    {t("columns.periodUnitCost")}
                  </th>
                  <th className="py-2 px-2 text-right text-xs font-semibold text-foreground">
                    {t("columns.averageUnitCost")}
                  </th>
                  <th className="py-2 px-2 text-right text-xs font-semibold text-foreground">
                    {t("columns.consumedCostPeriod")}
                  </th>
                  <th className="hidden py-2 px-2 text-right text-xs font-semibold text-foreground md:table-cell">
                    {t("columns.consumedCostAvg")}
                  </th>
                  <th className="py-2 px-2 text-right text-xs font-semibold text-foreground">
                    {t("columns.marginPeriod")}
                  </th>
                  <th className="hidden py-2 px-2 text-right text-xs font-semibold text-foreground lg:table-cell">
                    {t("columns.usageCostVariance")}
                  </th>
                  <th className="py-2 pl-2 pr-4 text-right text-xs font-semibold text-foreground">
                    {t("columns.stockQtyVariance")}
                  </th>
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
                        <td className="py-2.5 pl-4 pr-2 text-sm text-foreground">
                          {formatInventoryItemLabel(row.name, row.code)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                          {row.periodUnitCost == null
                            ? (
                              <span className="text-muted">
                                {withInventoryCurrency(row.averageUnitCost)}*
                              </span>
                            )
                            : withInventoryCurrency(row.periodUnitCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                          {withInventoryCurrency(row.averageUnitCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                          {row.hasMissingCost
                            ? "—"
                            : withInventoryCurrency(row.consumedCostPeriod)}
                        </td>
                        <td className="hidden py-2.5 px-2 text-right text-sm tabular-nums md:table-cell">
                          {row.hasMissingCost
                            ? "—"
                            : withInventoryCurrency(row.consumedCostAvg)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 px-2 text-right text-sm font-medium tabular-nums",
                            profitClass(row.marginPeriod),
                          )}
                        >
                          {row.hasMissingCost
                            ? "—"
                            : withInventoryCurrency(row.marginPeriod)}
                        </td>
                        <td
                          className={cn(
                            "hidden py-2.5 px-2 text-right text-sm font-medium tabular-nums lg:table-cell",
                            varianceClass(row.usageCostVariance),
                          )}
                        >
                          {withInventoryCurrency(row.usageCostVariance)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pl-2 pr-4 text-right text-sm font-medium tabular-nums",
                            varianceClass(row.stockQtyVariance),
                          )}
                        >
                          {formatInventoryNumber(row.stockQtyVariance)}
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-neutral-50">
                          <td colSpan={8} className="px-4 py-4">
                            <SaleVsConsumptionItemExpand
                              row={row}
                              mode="costing"
                            />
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
  );
};
