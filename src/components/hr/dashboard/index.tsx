import {useCallback, useEffect, useMemo, useState} from "react";
import {useTranslation} from "react-i18next";
import {ArrowClockwiseIcon} from "@phosphor-icons/react";
import {ResponsiveLine} from "@nivo/line";
import {useDB} from "@/api/db/db.ts";
import {getHrOpsDashboard, type HrOpsDashboard, type HrOpsPerson} from "@/api/reports/labor/ops.dashboard.ts";
import {Button} from "@/components/common/input/button.tsx";
import {
  DashboardAttentionList,
  DashboardEmpty,
  DashboardError,
  DashboardKpi,
  DashboardSection,
  dashboardWidgetClass,
} from "@/components/common/dashboard/ops.dashboard.tsx";
import {useNivoTheme} from "@/lib/nivo-theme.ts";
import {cssVarRgb} from "@/lib/theme.ts";
import {formatNumber, withCurrency} from "@/lib/utils.ts";
import {toLuxonDateTime} from "@/lib/datetime.ts";

const peopleToAttention = (
  people: HrOpsPerson[],
  severity: "critical" | "warning" | "pending",
) =>
  people.map((person) => ({
    id: person.id,
    severity,
    title: person.name,
    detail: [person.department, person.detail].filter(Boolean).join(" · "),
    href: person.href,
  }));

export const HrDashboard = () => {
  const {t} = useTranslation("hr");
  const db = useDB();
  const nivoTheme = useNivoTheme();
  const primary = cssVarRgb("--primary", "0 70 254");
  const [data, setData] = useState<HrOpsDashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await getHrOpsDashboard(db);
      setData(next);
    } catch (err) {
      console.error("Failed to load HR dashboard", err);
      setData(null);
      setError(err instanceof Error ? err.message : t("messages.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const snapshot = data?.snapshot;
  const costDelta =
    snapshot && data?.yesterdayCost != null
      ? snapshot.laborCostToday - data.yesterdayCost
      : null;

  const attention = useMemo(() => {
    if (!data) return [];
    return [
      ...peopleToAttention(data.notArrived, "critical"),
      ...peopleToAttention(data.missing, "critical"),
      ...peopleToAttention(data.late, "warning"),
      ...peopleToAttention(data.pendingLeave, "pending"),
      ...peopleToAttention(data.pendingApprovals, "pending"),
      ...peopleToAttention(data.expiringDocuments, "warning"),
    ].slice(0, 24);
  }, [data]);

  const chartData = useMemo(
    () => [
      {
        id: t("dashboard.laborTrend"),
        data: (data?.trend ?? []).map((point) => ({x: point.period, y: point.totalCost})),
      },
    ],
    [data?.trend, t],
  );

  if (loading && !data) {
    return <div className="text-muted">{t("buttons.loading")}</div>;
  }

  if (error && !data) {
    return <DashboardError message={error} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-foreground">{t("dashboard.title")}</h2>
          <p className="text-sm text-muted mt-1">
            {snapshot?.asOf
              ? t("dashboard.asOf", {
                  time: toLuxonDateTime(snapshot.asOf).toFormat(import.meta.env.VITE_DATE_TIME_FORMAT),
                })
              : null}
          </p>
        </div>
        <Button
          variant="primary"
          icon={ArrowClockwiseIcon}
          onClick={() => void loadSnapshot()}
          disabled={loading}
        >
          {t("dashboard.refreshSnapshot")}
        </Button>
      </div>

      {error ? <DashboardError message={error} /> : null}

      <DashboardSection title={t("dashboard.workforceNow")}>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <DashboardKpi label={t("dashboard.scheduledToday")} value={snapshot?.scheduledTodayCount ?? 0} />
          <DashboardKpi label={t("dashboard.clockedIn")} value={snapshot?.clockedInCount ?? 0} />
          <DashboardKpi label={t("dashboard.onBreak")} value={snapshot?.onBreakCount ?? 0} />
          <DashboardKpi
            label={t("dashboard.lateToday")}
            value={snapshot?.lateTodayCount ?? 0}
            tone={(snapshot?.lateTodayCount ?? 0) > 0 ? "warning" : "default"}
          />
          <DashboardKpi
            label={t("dashboard.missing")}
            value={snapshot?.missingCount ?? 0}
            tone={(snapshot?.missingCount ?? 0) > 0 ? "danger" : "default"}
          />
          <DashboardKpi label={t("dashboard.headcount")} value={snapshot?.activeHeadcount ?? 0} />
        </div>
      </DashboardSection>

      <DashboardSection title={t("dashboard.needsAttention")} subtitle={t("dashboard.needsAttentionHelp")}>
        <DashboardAttentionList items={attention} empty={t("dashboard.noAttention")} />
      </DashboardSection>

      <div className="grid lg:grid-cols-2 gap-4">
        <DashboardSection title={t("dashboard.coverage")} subtitle={t("dashboard.coverageHelp")}>
          {(data?.coverage.length ?? 0) === 0 ? (
            <DashboardEmpty message={t("empty.noShifts")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm bg-surface-elevated">
                <thead>
                  <tr>
                    <th>{t("columns.department")}</th>
                    <th>{t("dashboard.scheduledToday")}</th>
                    <th>{t("dashboard.present")}</th>
                    <th>{t("columns.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.coverage.map((row) => (
                    <tr key={row.department}>
                      <td>{row.department === "Unassigned" ? t("dashboard.unassigned") : row.department}</td>
                      <td>{row.scheduled}</td>
                      <td>{row.present}</td>
                      <td
                        className={
                          row.status === "understaffed"
                            ? "text-danger-600"
                            : row.status === "overstaffed"
                              ? "text-warning-700"
                              : "text-success-700"
                        }
                      >
                        {t(`dashboard.coverageStatus.${row.status}`)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardSection>

        <DashboardSection title={t("dashboard.leaveToday")}>
          {(data?.leaveToday.length ?? 0) === 0 ? (
            <DashboardEmpty message={t("dashboard.noLeaveToday")} />
          ) : (
            <DashboardAttentionList
              items={peopleToAttention(data?.leaveToday ?? [], "pending")}
              empty={t("dashboard.noLeaveToday")}
            />
          )}
        </DashboardSection>
      </div>

      <DashboardSection title={t("dashboard.laborPerformance")}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <DashboardKpi
            label={t("dashboard.laborCostToday")}
            value={withCurrency(snapshot?.laborCostToday ?? 0)}
            hint={
              costDelta == null
                ? undefined
                : t("dashboard.vsYesterday", {amount: withCurrency(costDelta)})
            }
          />
          <DashboardKpi label={t("dashboard.laborPercent")} value={`${formatNumber(snapshot?.laborPercent ?? 0)}%`} />
          <DashboardKpi label={t("dashboard.salesToday")} value={withCurrency(snapshot?.salesToday ?? 0)} />
          <DashboardKpi
            label={t("dashboard.salesPerLaborHour")}
            value={withCurrency(snapshot?.salesPerLaborHour ?? 0)}
          />
          <DashboardKpi label={t("dashboard.projectedCost")} value={withCurrency(snapshot?.projectedEodCost ?? 0)} />
          <DashboardKpi label={t("dashboard.overtimeToday")} value={formatNumber(snapshot?.overtimeHoursToday ?? 0)} />
          <DashboardKpi label={t("dashboard.avgHourlyCost")} value={withCurrency(snapshot?.avgHourlyCost ?? 0)} />
          <DashboardKpi
            label={t("dashboard.pendingApprovals")}
            value={snapshot?.pendingApprovals ?? 0}
            tone={(snapshot?.pendingApprovals ?? 0) > 0 ? "warning" : "default"}
          />
        </div>
        <div className={`${dashboardWidgetClass} h-[280px] mt-4`}>
          <h3 className="text-base font-semibold mb-3">{t("dashboard.laborTrend")}</h3>
          {chartData[0].data.length > 0 ? (
            <ResponsiveLine
              data={chartData}
              margin={{top: 16, right: 16, bottom: 48, left: 64}}
              xScale={{type: "point"}}
              yScale={{type: "linear", min: 0}}
              axisBottom={{tickRotation: -35}}
              axisLeft={{format: (value) => withCurrency(value).replace(/\.00$/, "")}}
              colors={[primary]}
              pointSize={7}
              useMesh
              theme={nivoTheme}
            />
          ) : (
            <DashboardEmpty message={t("dashboard.noTrend")} />
          )}
        </div>
      </DashboardSection>

      <div className="grid lg:grid-cols-2 gap-4">
        <DashboardSection title={t("dashboard.upcomingShifts")}>
          {(data?.upcomingShifts.length ?? 0) === 0 ? (
            <DashboardEmpty message={t("empty.noShifts")} />
          ) : (
            <DashboardAttentionList
              items={peopleToAttention(data?.upcomingShifts ?? [], "pending")}
              empty={t("empty.noShifts")}
            />
          )}
        </DashboardSection>
        <DashboardSection title={t("dashboard.recentTimeEntries")}>
          {(data?.recentEntries.length ?? 0) === 0 ? (
            <DashboardEmpty message={t("empty.noTimeEntries")} />
          ) : (
            <DashboardAttentionList
              items={peopleToAttention(data?.recentEntries ?? [], "pending")}
              empty={t("empty.noTimeEntries")}
            />
          )}
        </DashboardSection>
      </div>

      <DashboardSection title={t("dashboard.planning")}>
        <div className="grid md:grid-cols-2 gap-3">
          <div className={dashboardWidgetClass}>
            <div className="text-sm text-muted">{t("dashboard.openPayrollPeriod")}</div>
            <div className="text-lg font-semibold mt-1">
              {data?.openPayrollPeriod?.name ?? t("dashboard.noOpenPayroll")}
            </div>
          </div>
          <div className={dashboardWidgetClass}>
            <div className="text-sm text-muted">{t("dashboard.staffNeedEstimate")}</div>
            {data?.staffNeed ? (
              <>
                <div className="text-lg font-semibold mt-1">
                  {t("dashboard.recommendedHeadcount", {count: data.staffNeed.recommendedHeadcount})}
                </div>
                <p className="text-xs text-muted mt-1">{data.staffNeed.confidenceNote}</p>
              </>
            ) : (
              <div className="text-sm text-muted mt-1">{t("dashboard.noStaffNeed")}</div>
            )}
          </div>
        </div>
      </DashboardSection>
    </div>
  );
};
