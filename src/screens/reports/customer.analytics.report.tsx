import {useEffect, useMemo, useState} from "react";
import {useTranslation} from "react-i18next";
import {ReportsLayout} from "@/screens/partials/reports.layout.tsx";
import {useDB} from "@/api/db/db.ts";
import {parseDateRangeFromParams} from "@/api/reports/shared/filters.ts";
import {
  aggregateCustomerAnalytics,
  CUSTOMER_ANALYTICS_FETCHES,
  type CustomerAnalyticsRow,
} from "@/api/reports/sales/customers.ts";
import {fetchPaidOrders} from "@/api/reports/sales/fetch.ts";
import type {Order} from "@/api/model/order.ts";
import {useReportBranchScope} from "@/hooks/useReportBranchScope.ts";
import {BranchBreakdown} from "@/components/reports/branch.breakdown.tsx";
import {CustomerAnalyticsDossier} from "@/components/customers/customer.analytics.dossier.tsx";
import {formatDateTime} from "@/lib/datetime.ts";
import {formatNumber, withCurrency} from "@/lib/utils.ts";

const parseFilters = () => {
  const params = new URLSearchParams(window.location.search);
  return {
    ...parseDateRangeFromParams(params),
    query: params.get("q") || "",
  };
};

export const CustomerAnalyticsReport = () => {
  const {t} = useTranslation("reports");
  const db = useDB();
  const branchScope = useReportBranchScope();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CustomerAnalyticsRow | null>(null);

  const filters = useMemo(parseFilters, []);
  const subtitle = filters.startDate && filters.endDate
    ? `${filters.startDate} to ${filters.endDate}`
    : undefined;

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const paid = await fetchPaidOrders(db, {
        startDate: filters.startDate,
        endDate: filters.endDate,
        branchIds: branchScope.branchIds,
        fetches: CUSTOMER_ANALYTICS_FETCHES,
      });
      setOrders(paid);
    } catch (err) {
      console.error("Failed to load customer analytics report", err);
      setError(err instanceof Error ? err.message : t("errors.unableToLoad"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!branchScope.ready) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- omit db
  }, [branchScope.ready, branchScope.branchIds, filters.startDate, filters.endDate, filters.query]);

  if (loading || !branchScope.ready) {
    return (
      <ReportsLayout title={t("titles.customerAnalytics")} subtitle={subtitle}>
        <div className="py-12 text-center text-muted">{t("loading.customerAnalytics")}</div>
      </ReportsLayout>
    );
  }

  if (error) {
    return (
      <ReportsLayout title={t("titles.customerAnalytics")} subtitle={subtitle}>
        <div className="py-12 text-center text-danger">{t("errors.failedToLoad", {error})}</div>
      </ReportsLayout>
    );
  }

  return (
    <ReportsLayout onRefresh={() => void load()} title={t("titles.customerAnalytics")} subtitle={subtitle}>
      <BranchBreakdown
        enabled={branchScope.isByBranch}
        rows={orders}
        labels={branchScope.branchLabels}
        branchOrder={branchScope.branchOrder}
        renderSection={({rows, key}) => (
          <CustomerAnalyticsBody
            key={key}
            orders={rows}
            query={filters.query}
            startDate={filters.startDate}
            endDate={filters.endDate}
            onOpen={setSelected}
          />
        )}
      />
      <CustomerAnalyticsDossier
        open={Boolean(selected)}
        customer={selected}
        onClose={() => setSelected(null)}
      />
    </ReportsLayout>
  );
};

const CustomerAnalyticsBody = ({
  orders,
  query,
  startDate,
  endDate,
  onOpen,
}: {
  orders: Order[];
  query: string;
  startDate?: string;
  endDate?: string;
  onOpen: (row: CustomerAnalyticsRow) => void;
}) => {
  const {t} = useTranslation("reports");
  const data = useMemo(
    () => aggregateCustomerAnalytics(orders, {query, startDate, endDate}),
    [orders, query, startDate, endDate],
  );

  if (data.customers.length === 0 && data.unattached.orderCount === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted">
        {t("errors.noDataForFilters", {defaultValue: "No data available for the selected filters"})}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <SummaryCard label={t("customerAnalytics.linkedCustomers")} value={formatNumber(data.customers.length, 0)} />
        <SummaryCard label={t("customerAnalytics.linkedOrders")} value={formatNumber(data.linkedOrderCount, 0)} />
        <SummaryCard label={t("customerAnalytics.linkedSales")} value={withCurrency(data.linkedNetSales)} />
        <SummaryCard
          label={t("customerAnalytics.unattached")}
          value={`${formatNumber(data.unattached.orderCount, 0)} · ${withCurrency(data.unattached.netSales)}`}
        />
      </div>
      <p className="text-sm text-muted">{t("customerAnalytics.relatedReports")}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" data-testid="customer-analytics-table">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="py-2 font-medium">{t("columns.customer")}</th>
              <th className="py-2 font-medium">{t("columns.phone")}</th>
              <th className="py-2 text-right font-medium">{t("customerAnalytics.orders")}</th>
              <th className="py-2 text-right font-medium">{t("customerAnalytics.frequency")}</th>
              <th className="py-2 text-right font-medium">{t("customerAnalytics.sales")}</th>
              <th className="py-2 text-right font-medium">{t("customerAnalytics.averageTicket")}</th>
              <th className="py-2 font-medium">{t("customerAnalytics.lastOrder")}</th>
              <th className="py-2 font-medium">{t("customerAnalytics.topDish")}</th>
            </tr>
          </thead>
          <tbody>
            {data.customers.map((row) => (
              <tr
                key={row.customerId}
                className="cursor-pointer border-b border-border hover:bg-surface"
                onClick={() => onOpen(row)}
              >
                <td className="py-2">{row.name}</td>
                <td className="py-2">{row.phone || "—"}</td>
                <td className="py-2 text-right tabular-nums">{formatNumber(row.orderCount, 0)}</td>
                <td className="py-2 text-right tabular-nums">
                  {t("customerAnalytics.per30Days", {count: row.ordersPer30Days})}
                </td>
                <td className="py-2 text-right tabular-nums">{withCurrency(row.netSales)}</td>
                <td className="py-2 text-right tabular-nums">{withCurrency(row.averageTicket)}</td>
                <td className="py-2">{row.lastOrderAt ? formatDateTime(row.lastOrderAt) : "—"}</td>
                <td className="py-2">{row.topDish || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const SummaryCard = ({label, value}: {label: string; value: string}) => (
  <div className="rounded-lg border border-border bg-surface px-3 py-2">
    <div className="text-xs font-medium text-muted">{label}</div>
    <div className="mt-1 text-sm font-semibold tabular-nums">{value}</div>
  </div>
);
