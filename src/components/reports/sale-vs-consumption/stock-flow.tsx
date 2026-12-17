import {Fragment} from "react";
import {useTranslation} from "react-i18next";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import type {SaleVsConsumptionReportData} from "@/components/reports/sale-vs-consumption/types.ts";
import {sectionCardClass} from "@/components/reports/sale-vs-consumption/format.ts";

type FlowStep = {
  key: string;
  qty: number;
  value?: number;
  emphasize?: boolean;
};

export const SaleVsConsumptionStockFlow = ({
  data,
}: {
  data: SaleVsConsumptionReportData;
}) => {
  const {t} = useTranslation("reports");

  const steps: FlowStep[] = [
    {
      key: "opening",
      qty: data.openingTotalQty,
      value: data.openingValuePeriod,
    },
    {
      key: "purchased",
      qty: data.purchasedTotalQty,
      value: data.purchaseTotal,
    },
    {
      key: "available",
      qty: data.availableTotalQty,
    },
    {
      key: "issued",
      qty: data.issuedTotalQty,
      value: data.issuanceTotal,
      emphasize: true,
    },
    {
      key: "consumed",
      qty: data.consumedTotalQty,
      value: data.consumptionTotalPeriod,
      emphasize: true,
    },
    {
      key: "wasted",
      qty: data.wasteTotalQty,
      value: data.wasteTotal,
    },
    {
      key: "expectedClosing",
      qty: data.expectedClosingTotalQty,
    },
    {
      key: "actualClosing",
      qty: data.actualClosingTotalQty,
      value: data.closingValuePeriod,
    },
  ];

  return (
    <div className={sectionCardClass}>
      <div className="border-b border-border bg-surface px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">
          {t("labels.stockFlowTitle")}
        </h3>
        <p className="mt-1 text-xs text-muted">{t("labels.stockFlowIssuedVsConsumed")}</p>
      </div>
      <div className="flex flex-wrap items-stretch gap-2 p-4">
        {steps.map((step, index) => (
          <Fragment key={step.key}>
            {index > 0 && (
              <div className="hidden items-center text-muted sm:flex" aria-hidden>
                →
              </div>
            )}
            <div
              className={`min-w-[120px] flex-1 rounded-md border px-3 py-2 ${
                step.emphasize
                  ? "border-primary-300 bg-primary-50"
                  : "border-border bg-surface"
              }`}
            >
              <div className="text-[11px] font-medium uppercase tracking-wide text-muted">
                {t(`labels.stockFlowStep.${step.key}`)}
              </div>
              <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                {formatInventoryNumber(step.qty)}
              </div>
              {step.value != null && (
                <div className="text-xs tabular-nums text-muted">
                  {withInventoryCurrency(step.value)}
                </div>
              )}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
};
