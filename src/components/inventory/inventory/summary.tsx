import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {ArrowClockwiseIcon} from "@phosphor-icons/react";
import {useDB} from "@/api/db/db.ts";
import {
  loadInventoryOpsInsights,
  loadInventoryOpsMovements,
  loadInventoryOpsSnapshot,
  loadInventoryOpsWorkflow,
  normalizeInventoryKey,
  type InventoryOpsInsights,
  type InventoryOpsMovements,
  type InventoryOpsSnapshot,
  type InventoryOpsWindow,
} from "@/api/reports/inventory/ops.dashboard.ts";
import {Button} from "@/components/common/input/button.tsx";
import {Input} from "@/components/common/input/input.tsx";
import {ReactSelect} from "@/components/common/input/custom.react.select.tsx";
import {
  DashboardAttentionList,
  DashboardEmpty,
  DashboardError,
  DashboardKpi,
  DashboardSection,
  dashboardWidgetClass,
} from "@/components/common/dashboard/ops.dashboard.tsx";
import {StoreInventoryCell} from "@/components/inventory/inventory/store.inventory.cell.tsx";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import {toLuxonDateTime} from "@/lib/datetime.ts";

type LocationOption = {label: string; value: string};

export const InventorySummary = () => {
  const {t} = useTranslation("inventory");
  const db = useDB();
  const queryRef = useRef(db);
  const [locationId, setLocationId] = useState("");
  const [window, setWindow] = useState<InventoryOpsWindow>("today");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize] = useState(10);
  const [snapshot, setSnapshot] = useState<InventoryOpsSnapshot | null>(null);
  const [workflow, setWorkflow] = useState<InventoryOpsSnapshot["attention"]>([]);
  const [movements, setMovements] = useState<InventoryOpsMovements | null>(null);
  const [insights, setInsights] = useState<InventoryOpsInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    queryRef.current = db;
  }, [db]);

  const load = useCallback(async () => {
    const client = {query: queryRef.current.query.bind(queryRef.current)};
    setLoading(true);
    setError(null);
    try {
      const nextSnapshot = await loadInventoryOpsSnapshot(client, {
        locationId: locationId || undefined,
      });
      setSnapshot(nextSnapshot);
      const [nextWorkflow, nextMovements] = await Promise.all([
        loadInventoryOpsWorkflow(client, nextSnapshot, {locationId: locationId || undefined}),
        loadInventoryOpsMovements(client, {window, locationId: locationId || undefined}),
      ]);
      setWorkflow(nextWorkflow);
      setMovements(nextMovements);
      setLoading(false);
      try {
        const nextInsights = await loadInventoryOpsInsights(client, nextSnapshot, window);
        setInsights(nextInsights);
      } catch (insightErr) {
        console.error("Failed to load inventory insights", insightErr);
        setInsights({neededToday: [], shortCount: 0, runout: [], variance: []});
      }
    } catch (err) {
      console.error("Failed to load inventory dashboard", err);
      setError(err instanceof Error ? err.message : t("dashboard.loadFailed"));
      setLoading(false);
    }
  }, [locationId, t, window]);

  useEffect(() => {
    void load();
  }, [load]);

  const locationOptions: LocationOption[] = useMemo(() => {
    const options = (snapshot?.allLocations ?? snapshot?.locations ?? []).map((location) => ({
      label: location.name,
      value: String(location.id),
    }));
    return [{label: t("dashboard.allStores"), value: ""}, ...options];
  }, [snapshot?.allLocations, snapshot?.locations, t]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const items = snapshot?.items ?? [];
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.name} ${item.code ?? ""} ${item.category?.name ?? ""} ${(item.suppliers ?? [])
        .map((supplier) => supplier.name)
        .join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [search, snapshot?.items]);

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const pageItems = filteredItems.slice(page * pageSize, page * pageSize + pageSize);

  const attention = useMemo(() => {
    const stock = snapshot?.attention ?? [];
    return [...stock, ...workflow].slice(0, 24).map((item) => ({
      id: item.id,
      severity: item.severity,
      title: item.title,
      detail: item.detail,
      href: item.href,
    }));
  }, [snapshot?.attention, workflow]);

  if (loading && !snapshot) {
    return <div className="text-muted">{t("dashboard.loading")}</div>;
  }

  if (error && !snapshot) {
    return <DashboardError message={error} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-foreground">{t("dashboard.title")}</h2>
          <p className="text-sm text-muted mt-1">
            {t("dashboard.asOf", {
              time: snapshot?.asOf
                ? toLuxonDateTime(snapshot.asOf).toFormat(import.meta.env.VITE_DATE_TIME_FORMAT)
                : "—",
            })}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[180px]">
            <ReactSelect
              options={locationOptions}
              value={locationOptions.find((option) => option.value === locationId) ?? locationOptions[0]}
              onChange={(option: LocationOption | null) => {
                setLocationId(option?.value ?? "");
                setPage(0);
              }}
            />
          </div>
          <div className="flex gap-2">
            <Button variant="primary" filled={window === "today"} onClick={() => setWindow("today")}>
              {t("dashboard.today")}
            </Button>
            <Button variant="primary" filled={window === "7d"} onClick={() => setWindow("7d")}>
              {t("dashboard.last7Days")}
            </Button>
          </div>
          <Button variant="primary" icon={ArrowClockwiseIcon} onClick={() => void load()} disabled={loading}>
            {t("dashboard.refresh")}
          </Button>
        </div>
      </div>

      {error ? <DashboardError message={error} /> : null}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <DashboardKpi label={t("dashboard.trackedItems")} value={snapshot?.trackedItems ?? 0} />
        <DashboardKpi
          label={t("dashboard.stockValue")}
          value={withInventoryCurrency(snapshot?.stockValue ?? 0)}
        />
        <DashboardKpi
          label={t("dashboard.belowReorder")}
          value={snapshot?.belowReorderCount ?? 0}
          tone={(snapshot?.belowReorderCount ?? 0) > 0 ? "warning" : "success"}
        />
        <DashboardKpi
          label={t("dashboard.outOfStock")}
          value={snapshot?.outOfStockCount ?? 0}
          tone={(snapshot?.outOfStockCount ?? 0) > 0 ? "danger" : "success"}
        />
        <DashboardKpi
          label={t("dashboard.consumedCost")}
          value={withInventoryCurrency(movements?.consumedCost ?? 0)}
          hint={t("dashboard.consumedQty", {qty: formatInventoryNumber(movements?.consumedQty ?? 0)})}
        />
        <DashboardKpi
          label={t("dashboard.waste")}
          value={formatInventoryNumber(movements?.wasteQty ?? 0)}
          tone={(movements?.wasteQty ?? 0) > 0 ? "warning" : "default"}
        />
      </div>

      <DashboardSection title={t("dashboard.needsAttention")} subtitle={t("dashboard.needsAttentionHelp")}>
        <DashboardAttentionList items={attention} empty={t("dashboard.noAttention")} />
      </DashboardSection>

      <div className="grid lg:grid-cols-2 gap-4">
        <DashboardSection title={t("dashboard.latestConsumption")}>
          {(movements?.latest.length ?? 0) === 0 ? (
            <DashboardEmpty message={t("dashboard.noConsumption")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm bg-surface-elevated">
                <thead>
                  <tr>
                    <th>{t("columns.name")}</th>
                    <th>{t("columns.location")}</th>
                    <th>{t("common:actions.type")}</th>
                    <th>{t("forms.quantity")}</th>
                    <th>{t("columns.stockValue")}</th>
                  </tr>
                </thead>
                <tbody>
                  {movements?.latest.map((row) => (
                    <tr key={row.id}>
                      <td>{row.itemName}</td>
                      <td>{row.locationName}</td>
                      <td className="capitalize">{row.type.replace(/_/g, " ")}</td>
                      <td>{formatInventoryNumber(row.quantity)}</td>
                      <td>{withInventoryCurrency(row.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardSection>

        <DashboardSection title={t("dashboard.topConsumed")}>
          {(movements?.topConsumed.length ?? 0) === 0 ? (
            <DashboardEmpty message={t("dashboard.noConsumption")} />
          ) : (
            <div className="card-nested divide-y divide-border">
              {movements?.topConsumed.map((row) => (
                <div key={row.itemId} className="flex justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="truncate">{row.name}</span>
                  <span className="text-muted tabular-nums">
                    {formatInventoryNumber(row.quantity)} · {withInventoryCurrency(row.cost)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashboardSection>
      </div>

      <DashboardSection title={t("dashboard.insights")} subtitle={t("dashboard.insightsHelp")}>
        {!insights ? (
          <DashboardEmpty message={t("dashboard.loadingInsights")} />
        ) : (
          <div className="grid lg:grid-cols-3 gap-4">
            <div className={`${dashboardWidgetClass} space-y-2`}>
              <div className="font-medium">{t("dashboard.neededToday")}</div>
              {insights.neededToday.length === 0 ? (
                <p className="text-sm text-muted">{t("dashboard.noShortfall")}</p>
              ) : (
                insights.neededToday.map((row) => (
                  <div key={row.itemId} className="text-sm flex justify-between gap-2">
                    <span className="truncate">{row.name}</span>
                    <span className="text-danger-600 tabular-nums">
                      {formatInventoryNumber(row.shortfall)} {row.uom}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className={`${dashboardWidgetClass} space-y-2`}>
              <div className="font-medium">{t("dashboard.runout")}</div>
              {insights.runout.length === 0 ? (
                <p className="text-sm text-muted">{t("dashboard.noRunout")}</p>
              ) : (
                insights.runout.map((row) => (
                  <div key={row.itemId} className="text-sm flex justify-between gap-2">
                    <span className="truncate">{row.name}</span>
                    <span className="text-muted tabular-nums">
                      {row.daysOfCover != null ? t("dashboard.daysCover", {days: formatInventoryNumber(row.daysOfCover)}) : "—"}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className={`${dashboardWidgetClass} space-y-2`}>
              <div className="font-medium">{t("dashboard.variance")}</div>
              {insights.variance.length === 0 ? (
                <p className="text-sm text-muted">{t("dashboard.noVariance")}</p>
              ) : (
                insights.variance.map((row) => (
                  <div key={row.itemId} className="text-sm flex justify-between gap-2">
                    <span className="truncate">{row.name}</span>
                    <span className="tabular-nums">{formatInventoryNumber(row.variance)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </DashboardSection>

      <DashboardSection title={t("dashboard.stockSnapshot")} subtitle={t("dashboard.stockSnapshotHelp")}>
        <div className="max-w-sm">
          <div>
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder={t("dashboard.searchItems")}
          />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table table-hover table-sm bg-surface-elevated">
            <thead>
              <tr>
                <th>{t("columns.name")}</th>
                <th>{t("columns.code")}</th>
                <th>{t("columns.category")}</th>
                {(snapshot?.locations ?? []).map((location) => (
                  <th key={String(location.id)}>{location.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={3 + (snapshot?.locations.length ?? 0)} className="text-muted">
                    {t("dashboard.noItems")}
                  </td>
                </tr>
              ) : (
                pageItems.map((item) => (
                  <tr key={String(item.id)}>
                    <td>{item.name}</td>
                    <td>{item.code}</td>
                    <td>{item.category?.name}</td>
                    {(snapshot?.locations ?? []).map((location) => {
                      const key = normalizeInventoryKey(location.id);
                      const cell = item.stockByLocation[key];
                      return (
                        <td key={key}>
                          <StoreInventoryCell
                            item={item}
                            locationId={String(location.id)}
                            quantity={cell?.quantity ?? 0}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted">
            {t("dashboard.pageStatus", {page: page + 1, pages: pageCount, total: filteredItems.length})}
          </span>
          <div className="flex gap-2">
            <Button variant="primary" disabled={page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>
              {t("common:actions.back")}
            </Button>
            <Button
              variant="primary"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage((value) => value + 1)}
            >
              {t("common:actions.next")}
            </Button>
          </div>
        </div>
      </DashboardSection>
    </div>
  );
};
