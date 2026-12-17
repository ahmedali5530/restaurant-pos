import {useMemo, type ReactNode} from "react";
import {useTranslation} from "react-i18next";
import {ResponsiveBar} from "@nivo/bar";
import {ResponsiveLine} from "@nivo/line";
import {useNivoColors, useNivoTheme} from "@/lib/nivo-theme.ts";
import {formatInventoryItemLabel} from "@/lib/inventory/item.label.ts";
import type {SaleVsConsumptionReportData} from "@/components/reports/sale-vs-consumption/types.ts";
import {sectionCardClass} from "@/components/reports/sale-vs-consumption/format.ts";

const ChartCard = ({
  title,
  children,
  empty,
}: {
  title: string;
  children: ReactNode;
  empty?: boolean;
}) => {
  const {t} = useTranslation("reports");
  return (
    <div className={sectionCardClass}>
      <div className="border-b border-border bg-surface px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="h-[260px] p-2">
        {empty ? (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            {t("empty.noChartData")}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};

export const SaleVsConsumptionCharts = ({
  data,
}: {
  data: SaleVsConsumptionReportData;
}) => {
  const {t} = useTranslation("reports");
  const nivoTheme = useNivoTheme();
  const colors = useNivoColors();

  const flowSeries = useMemo(() => {
    if (!data.dailyFlow.length) return [];
    return [
      {
        id: t("labels.purchases"),
        data: data.dailyFlow.map((row) => ({x: row.date, y: row.purchasedCost})),
      },
      {
        id: t("labels.consumption"),
        data: data.dailyFlow.map((row) => ({
          x: row.date,
          y: row.consumedCostPeriod,
        })),
      },
    ];
  }, [data.dailyFlow, t]);

  const topCostItems = useMemo(
    () =>
      [...data.byItem]
        .sort((a, b) => b.consumedCostPeriod - a.consumedCostPeriod)
        .slice(0, 8)
        .map((row) => ({
          item: formatInventoryItemLabel(row.name, row.code).slice(0, 24),
          cost: Number(row.consumedCostPeriod.toFixed(2)),
        })),
    [data.byItem],
  );

  const varianceItems = useMemo(
    () =>
      [...data.byItem]
        .sort(
          (a, b) =>
            Math.abs(b.stockQtyVariance) - Math.abs(a.stockQtyVariance),
        )
        .slice(0, 8)
        .filter((row) => row.stockQtyVariance !== 0)
        .map((row) => ({
          item: formatInventoryItemLabel(row.name, row.code).slice(0, 24),
          variance: Number(row.stockQtyVariance.toFixed(2)),
        })),
    [data.byItem],
  );

  const wasteItems = useMemo(
    () =>
      [...data.byItem]
        .filter((row) => row.wasteCost > 0)
        .sort((a, b) => b.wasteCost - a.wasteCost)
        .slice(0, 8)
        .map((row) => ({
          item: formatInventoryItemLabel(row.name, row.code).slice(0, 24),
          waste: Number(row.wasteCost.toFixed(2)),
        })),
    [data.byItem],
  );

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard
        title={t("labels.chartPurchasesVsConsumption")}
        empty={!flowSeries.length || !flowSeries.some((s) => s.data.length)}
      >
        <ResponsiveLine
          data={flowSeries}
          margin={{top: 16, right: 16, bottom: 48, left: 52}}
          xScale={{type: "point"}}
          yScale={{type: "linear", min: 0, max: "auto"}}
          curve="monotoneX"
          axisBottom={{tickRotation: -35}}
          colors={colors}
          pointSize={5}
          useMesh
          theme={nivoTheme}
          legends={[
            {
              anchor: "bottom",
              direction: "row",
              translateY: 42,
              itemWidth: 100,
              itemHeight: 14,
              symbolSize: 8,
            },
          ]}
        />
      </ChartCard>

      <ChartCard
        title={t("labels.chartTopConsumedCost")}
        empty={!topCostItems.length}
      >
        <ResponsiveBar
          data={topCostItems}
          keys={["cost"]}
          indexBy="item"
          margin={{top: 16, right: 16, bottom: 56, left: 52}}
          padding={0.3}
          colors={[colors[0]]}
          axisBottom={{tickRotation: -30}}
          theme={nivoTheme}
          enableLabel={false}
        />
      </ChartCard>

      <ChartCard
        title={t("labels.chartStockVariance")}
        empty={!varianceItems.length}
      >
        <ResponsiveBar
          data={varianceItems}
          keys={["variance"]}
          indexBy="item"
          margin={{top: 16, right: 16, bottom: 56, left: 52}}
          padding={0.3}
          colors={[colors[1] || colors[0]]}
          axisBottom={{tickRotation: -30}}
          theme={nivoTheme}
          enableLabel={false}
        />
      </ChartCard>

      <ChartCard
        title={t("labels.chartWasteByItem")}
        empty={!wasteItems.length}
      >
        <ResponsiveBar
          data={wasteItems}
          keys={["waste"]}
          indexBy="item"
          margin={{top: 16, right: 16, bottom: 56, left: 52}}
          padding={0.3}
          colors={[colors[2] || colors[0]]}
          axisBottom={{tickRotation: -30}}
          theme={nivoTheme}
          enableLabel={false}
        />
      </ChartCard>
    </div>
  );
};
