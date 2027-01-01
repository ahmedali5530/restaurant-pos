import {useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {ReportsLayout} from "@/screens/partials/reports.layout.tsx";
import {useDB} from "@/api/db/db.ts";
import {useShowInclusivePrices} from "@/hooks/useShowInclusivePrices.ts";
import {Button} from "@/components/common/input/button.tsx";
import {getSaleVsConsumptionReport} from "@/api/reports/inventory/consumption.ts";
import {SaleVsConsumptionAlerts} from "@/components/reports/sale-vs-consumption/alerts.tsx";
import {SaleVsConsumptionCharts} from "@/components/reports/sale-vs-consumption/charts.tsx";
import {SaleVsConsumptionCostingPanel} from "@/components/reports/sale-vs-consumption/costing-table.tsx";
import {SaleVsConsumptionManagementKpis} from "@/components/reports/sale-vs-consumption/management-kpis.tsx";
import {SaleVsConsumptionStockFlow} from "@/components/reports/sale-vs-consumption/stock-flow.tsx";
import {SaleVsConsumptionStorekeeperTable} from "@/components/reports/sale-vs-consumption/storekeeper-table.tsx";
import {SaleVsConsumptionTabs} from "@/components/reports/sale-vs-consumption/tabs.tsx";
import type {
  SaleVsConsumptionReportData,
  SaleVsConsumptionTab,
} from "@/components/reports/sale-vs-consumption/types.ts";
import { DownloadSimpleIcon } from "@phosphor-icons/react";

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

export const SaleVsConsumptionReport = () => {
  const {t} = useTranslation("reports");
  const db = useDB();
  const {enabled: showInclusive} = useShowInclusivePrices();
  const queryRef = useRef(db.query);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SaleVsConsumptionReportData | null>(null);
  const [tab, setTab] = useState<SaleVsConsumptionTab>("management");

  const filters = useMemo(parseFilters, []);
  const itemIdsKey = filters.itemIds.join(",");

  const subtitle = useMemo(() => {
    const parts: string[] = [];
    if (filters.startDate && filters.endDate) {
      parts.push(`${filters.startDate} → ${filters.endDate}`);
    }
    if (filters.locationId) {
      parts.push(`${t("filters.location")}: ${filters.locationId}`);
    }
    if (filters.itemIds.length) {
      parts.push(
        t("labels.filteredItemsCount", {count: filters.itemIds.length}),
      );
    }
    return parts.length ? parts.join(" · ") : undefined;
  }, [filters.startDate, filters.endDate, filters.locationId, filters.itemIds.length, t]);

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
      t("columns.availableQty"),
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
      t("columns.remainingStockValue"),
      t("columns.lastPhysicalCount"),
      t("columns.allocatedSale"),
      t("columns.marginPeriod"),
      t("columns.marginAvg"),
      t("columns.usageQtyVariance"),
      t("columns.usageCostVariance"),
      t("columns.stockQtyVariance"),
      t("columns.hasMissingCost"),
    ];

    const rows = data.byItem.map((row) => [
      row.name,
      row.code || "",
      row.uom || "",
      String(row.openingQty),
      String(row.purchasedQty),
      String(row.purchasedCost),
      String(row.availableQty),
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
      String(row.remainingStockValue),
      row.lastPhysicalCount == null ? "" : String(row.lastPhysicalCount),
      String(row.allocatedSale),
      String(row.marginPeriod),
      String(row.marginAvg),
      String(row.usageQtyVariance),
      String(row.usageCostVariance),
      String(row.stockQtyVariance),
      row.hasMissingCost ? "yes" : "no",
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
        <div className="py-12 text-center text-red-600">
          {t("errors.failedToLoad", {error})}
        </div>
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
          icon={DownloadSimpleIcon}
          onClick={handleExportCsv}
        >
          {t("actions.downloadCsv")}
        </Button>
      )}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SaleVsConsumptionTabs value={tab} onChange={setTab} />
          <p className="text-xs text-muted">
            {t("labels.costingStatusLabel")}:{" "}
            <span className="font-medium text-foreground">
              {t(`labels.costingStatus.${data.costingStatus}`)}
            </span>
          </p>
        </div>

        <SaleVsConsumptionAlerts data={data} />

        {tab === "management" && (
          <div className="space-y-6">
            <SaleVsConsumptionManagementKpis data={data} />
            <SaleVsConsumptionStockFlow data={data} />
            <SaleVsConsumptionCharts data={data} />
          </div>
        )}

        {tab === "storekeeper" && (
          <SaleVsConsumptionStorekeeperTable rows={data.byItem} />
        )}

        {tab === "costing" && (
          <SaleVsConsumptionCostingPanel data={data} />
        )}
      </div>
    </ReportsLayout>
  );
};
