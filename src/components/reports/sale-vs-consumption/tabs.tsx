import {useTranslation} from "react-i18next";
import {cn} from "@/lib/utils.ts";
import type {SaleVsConsumptionTab} from "@/components/reports/sale-vs-consumption/types.ts";

const TABS: SaleVsConsumptionTab[] = ["management", "storekeeper", "costing"];

export const SaleVsConsumptionTabs = ({
  value,
  onChange,
}: {
  value: SaleVsConsumptionTab;
  onChange: (tab: SaleVsConsumptionTab) => void;
}) => {
  const {t} = useTranslation("reports");

  return (
    <div
      className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1"
      role="tablist"
      aria-label={t("labels.saleVsConsumptionTabs")}
    >
      {TABS.map((tab) => {
        const active = value === tab;
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-white"
                : "text-muted hover:bg-neutral-100 hover:text-foreground",
            )}
            onClick={() => onChange(tab)}
          >
            {t(`labels.saleVsConsumptionTab.${tab}`)}
          </button>
        );
      })}
    </div>
  );
};
