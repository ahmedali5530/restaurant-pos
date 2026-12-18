import {Fragment, useState} from "react";
import {useTranslation} from "react-i18next";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import {formatInventoryItemLabel} from "@/lib/inventory/item.label.ts";
import type {SaleVsConsumptionItemRow} from "@/api/reports/inventory/consumption.ts";
import {SaleVsConsumptionItemExpand} from "@/components/reports/sale-vs-consumption/item-expand.tsx";
import {
  rowHighlightClass,
  sectionCardClass,
  varianceClass,
} from "@/components/reports/sale-vs-consumption/format.ts";
import {cn} from "@/lib/utils.ts";

export const SaleVsConsumptionStorekeeperTable = ({
  rows,
}: {
  rows: SaleVsConsumptionItemRow[];
}) => {
  const {t} = useTranslation("reports");
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  return (
    <div className={sectionCardClass}>
      <div className="border-b border-border bg-surface px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">
          {t("labels.storekeeperStockTable")}
        </h3>
        <p className="mt-1 text-xs text-muted">{t("labels.stockFlowHelp")}</p>
      </div>

      {rows.length === 0 ? (
        <div className="py-8 text-center text-sm text-muted">
          {t("empty.noItemActivity")}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-200">
            <thead className="bg-surface">
              <tr>
                <th
                  colSpan={2}
                  className="border-b border-x border-border py-2 pl-4 pr-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted"
                >
                  {t("labels.groupIdentity")}
                </th>
                <th
                  colSpan={3}
                  className="border-b border-x border-border py-2 px-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted"
                >
                  {t("labels.groupIn")}
                </th>
                <th
                  colSpan={3}
                  className="border-b border-x border-border py-2 px-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted"
                >
                  {t("labels.groupOut")}
                </th>
                <th
                  colSpan={4}
                  className="border-b border-x border-border py-2 pl-2 pr-4 text-center text-[11px] font-semibold uppercase tracking-wide text-muted"
                >
                  {t("labels.groupClose")}
                </th>
              </tr>
              <tr>
                <th className="py-2 pl-4 pr-2 text-left text-xs font-semibold text-foreground border-x">
                  {t("columns.itemName")}
                </th>
                <th className="hidden py-2 px-2 text-left text-xs font-semibold text-foreground md:table-cell border-x">
                  {t("columns.uom")}
                </th>
                <th className="py-2 px-2 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.openingQty")}
                </th>
                <th className="py-2 px-2 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.purchasedQty")}
                </th>
                <th className="hidden py-2 px-2 text-right text-xs font-semibold text-foreground lg:table-cell border-x">
                  {t("columns.availableQty")}
                </th>
                <th className="py-2 px-2 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.issuedQty")}
                </th>
                <th className="py-2 px-2 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.consumedQty")}
                </th>
                <th className="hidden py-2 px-2 text-right text-xs font-semibold text-foreground md:table-cell border-x">
                  {t("columns.wasteQty")}
                </th>
                <th className="hidden py-2 px-2 text-right text-xs font-semibold text-foreground xl:table-cell border-x">
                  {t("columns.expectedClosingQty")}
                </th>
                <th className="py-2 px-2 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.actualClosingQty")}
                </th>
                <th className="py-2 px-2 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.stockQtyVariance")}
                </th>
                <th className="py-2 pl-2 pr-4 text-right text-xs font-semibold text-foreground border-x">
                  {t("columns.remainingStockValue")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 bg-surface-elevated">
              {rows.map((row) => {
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
                      <td className="hidden py-2.5 px-2 text-sm text-muted md:table-cell">
                        {row.uom || "—"}
                      </td>
                      <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                        {formatInventoryNumber(row.openingQty)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                        {formatInventoryNumber(row.purchasedQty)}
                      </td>
                      <td className="hidden py-2.5 px-2 text-right text-sm tabular-nums lg:table-cell">
                        {formatInventoryNumber(row.availableQty)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                        {formatInventoryNumber(row.issuedQty)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                        {formatInventoryNumber(row.consumedQty)}
                      </td>
                      <td className="hidden py-2.5 px-2 text-right text-sm tabular-nums md:table-cell">
                        {formatInventoryNumber(row.wasteQty)}
                      </td>
                      <td className="hidden py-2.5 px-2 text-right text-sm tabular-nums xl:table-cell">
                        {formatInventoryNumber(row.expectedClosingQty)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-sm tabular-nums">
                        {formatInventoryNumber(row.actualClosingQty)}
                      </td>
                      <td
                        className={cn(
                          "py-2.5 px-2 text-right text-sm font-medium tabular-nums",
                          varianceClass(row.stockQtyVariance),
                        )}
                      >
                        {formatInventoryNumber(row.stockQtyVariance)}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right text-sm tabular-nums">
                        {row.hasMissingCost
                          ? "—"
                          : withInventoryCurrency(row.remainingStockValue)}
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="bg-neutral-50">
                        <td colSpan={12} className="px-4 py-4">
                          <SaleVsConsumptionItemExpand
                            row={row}
                            mode="storekeeper"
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
  );
};
