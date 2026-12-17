import type {ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import type {SaleVsConsumptionItemRow} from "@/api/reports/inventory/consumption.ts";

const isPurchase = (type: string) => type === "purchase";
const isIssue = (type: string) => type === "issue" || type === "buffet_consumption";
const isWaste = (type: string) => type === "waste";
const isOther = (type: string) =>
  !isPurchase(type) && !isIssue(type) && !isWaste(type);

export const SaleVsConsumptionItemExpand = ({
  row,
  mode,
}: {
  row: SaleVsConsumptionItemRow;
  mode: "storekeeper" | "costing";
}) => {
  const {t} = useTranslation("reports");
  const movements = row.movements || [];
  const purchases = movements.filter((m) => isPurchase(m.referenceType));
  const issues = movements.filter((m) => isIssue(m.referenceType));
  const wasteAndOther = movements.filter(
    (m) => isWaste(m.referenceType) || isOther(m.referenceType),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DetailBlock title={t("labels.purchaseHistory")}>
        {!purchases.length ? (
          <Empty>{t("empty.noPeriodMovements")}</Empty>
        ) : (
          <MiniTable
            headers={[
              t("columns.date"),
              t("columns.supplier"),
              t("columns.quantity"),
              t("columns.unitCost"),
              t("columns.cost"),
            ]}
            rows={purchases.map((m) => [
              m.businessDate,
              m.supplierName || "—",
              formatInventoryNumber(m.quantity),
              withInventoryCurrency(m.unitCost),
              withInventoryCurrency(m.totalCost),
            ])}
          />
        )}
      </DetailBlock>

      <DetailBlock title={t("labels.issuanceHistory")}>
        {!issues.length ? (
          <Empty>{t("empty.noPeriodMovements")}</Empty>
        ) : (
          <MiniTable
            headers={[
              t("columns.date"),
              t("columns.location"),
              t("columns.type"),
              t("columns.quantity"),
              t("columns.cost"),
            ]}
            rows={issues.map((m) => [
              m.businessDate,
              m.locationName || "—",
              m.referenceType,
              formatInventoryNumber(m.quantity),
              withInventoryCurrency(m.totalCost),
            ])}
          />
        )}
      </DetailBlock>

      <DetailBlock title={t("labels.drivingDishes")}>
        {!(row.dishBreakdown?.length) ? (
          <Empty>{t("empty.noDrivingDishes")}</Empty>
        ) : (
          <MiniTable
            headers={[
              t("columns.dish"),
              t("columns.qtySold"),
              t("columns.ingredientQty"),
              t("columns.allocatedSale"),
            ]}
            rows={(row.dishBreakdown || []).map((dish) => [
              dish.dishName,
              formatInventoryNumber(dish.dishQtySold),
              formatInventoryNumber(dish.ingredientQty),
              withInventoryCurrency(dish.allocatedSale),
            ])}
          />
        )}
      </DetailBlock>

      <DetailBlock title={t("labels.wasteAndAdjustments")}>
        {!wasteAndOther.length ? (
          <Empty>{t("empty.noPeriodMovements")}</Empty>
        ) : (
          <MiniTable
            headers={[
              t("columns.date"),
              t("columns.type"),
              t("columns.quantity"),
              t("columns.cost"),
            ]}
            rows={wasteAndOther.map((m) => [
              m.businessDate,
              m.referenceType,
              formatInventoryNumber(m.quantity),
              withInventoryCurrency(m.totalCost),
            ])}
          />
        )}
      </DetailBlock>

      {(mode === "costing" || mode === "storekeeper") && (
        <DetailBlock title={t("labels.costCalculationDetails")}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">{t("columns.periodUnitCost")}</dt>
            <dd className="text-right tabular-nums text-foreground">
              {row.periodUnitCost == null
                ? `${withInventoryCurrency(row.averageUnitCost)}*`
                : withInventoryCurrency(row.periodUnitCost)}
            </dd>
            <dt className="text-muted">{t("columns.averageUnitCost")}</dt>
            <dd className="text-right tabular-nums text-foreground">
              {withInventoryCurrency(row.averageUnitCost)}
            </dd>
            <dt className="text-muted">{t("columns.consumedCostPeriod")}</dt>
            <dd className="text-right tabular-nums text-foreground">
              {withInventoryCurrency(row.consumedCostPeriod)}
            </dd>
            <dt className="text-muted">{t("columns.consumedCostAvg")}</dt>
            <dd className="text-right tabular-nums text-foreground">
              {withInventoryCurrency(row.consumedCostAvg)}
            </dd>
            <dt className="text-muted">{t("columns.marginPeriod")}</dt>
            <dd className="text-right tabular-nums text-foreground">
              {withInventoryCurrency(row.marginPeriod)}
            </dd>
            <dt className="text-muted">{t("columns.usageCostVariance")}</dt>
            <dd className="text-right tabular-nums text-foreground">
              {withInventoryCurrency(row.usageCostVariance)}
            </dd>
          </dl>
          {row.periodUnitCostIsFallback && (
            <p className="mt-2 text-xs text-warning-700">
              {t("labels.periodUnitCostFallback")}
            </p>
          )}
          {row.hasMissingCost && (
            <p className="mt-2 text-xs text-danger-700">
              {t("labels.incompleteCostingHelp")}
            </p>
          )}
        </DetailBlock>
      )}

      <DetailBlock title={t("labels.expectedVsActualReconciliation")}>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted">{t("columns.openingQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.openingQty)}</dd>
          <dt className="text-muted">{t("columns.purchasedQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.purchasedQty)}</dd>
          <dt className="text-muted">{t("columns.consumedQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.consumedQty)}</dd>
          <dt className="text-muted">{t("columns.wasteQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.wasteQty)}</dd>
          <dt className="text-muted">{t("columns.otherNetQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.otherNetQty)}</dd>
          <dt className="text-muted">{t("columns.expectedClosingQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.expectedClosingQty)}</dd>
          <dt className="text-muted">{t("columns.actualClosingQty")}</dt>
          <dd className="text-right tabular-nums">{formatInventoryNumber(row.actualClosingQty)}</dd>
          <dt className="text-muted">{t("columns.stockQtyVariance")}</dt>
          <dd className="text-right tabular-nums font-medium">
            {formatInventoryNumber(row.stockQtyVariance)}
          </dd>
          {row.lastPhysicalCount != null && (
            <>
              <dt className="text-muted">{t("columns.lastPhysicalCount")}</dt>
              <dd className="text-right tabular-nums">
                {formatInventoryNumber(row.lastPhysicalCount)}
              </dd>
            </>
          )}
        </dl>
      </DetailBlock>
    </div>
  );
};

const DetailBlock = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div>
    <h4 className="mb-2 text-sm font-semibold text-foreground">{title}</h4>
    {children}
  </div>
);

const Empty = ({children}: {children: ReactNode}) => (
  <p className="text-xs text-muted">{children}</p>
);

const MiniTable = ({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) => (
  <div className="overflow-x-auto">
    <table className="min-w-full divide-y divide-neutral-200">
      <thead>
        <tr>
          {headers.map((header) => (
            <th
              key={header}
              className="py-2 pr-2 text-left text-xs font-semibold text-muted"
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
                className={`py-2 pr-2 text-sm text-foreground ${
                  cellIndex > 0 ? "text-right tabular-nums" : ""
                }`}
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
