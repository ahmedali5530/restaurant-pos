import type {ReactNode} from "react";
import {Link} from "react-router";
import {useTranslation} from "react-i18next";

/** Nested on the white page card: surface fill + border so KPIs stay visible. */
export const dashboardWidgetClass = "bg-surface rounded-lg p-3 border border-border min-w-0";

export const DashboardKpi = ({
  label,
  value,
  tone = "default",
  hint,
}: {
  label: string;
  value: string | number;
  tone?: "default" | "warning" | "danger" | "success";
  hint?: string;
}) => {
  const toneClass =
    tone === "danger"
      ? "text-danger-600"
      : tone === "warning"
        ? "text-warning-700"
        : tone === "success"
          ? "text-success-700"
          : "text-foreground";
  return (
    <div className={dashboardWidgetClass}>
      <div className="text-sm text-muted">{label}</div>
      <div className={`text-2xl font-semibold mt-1 tabular-nums break-words ${toneClass}`}>{value}</div>
      {hint ? <div className="text-xs text-muted mt-1">{hint}</div> : null}
    </div>
  );
};

export const DashboardSection = ({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) => (
  <section className="space-y-3">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        {subtitle ? <p className="text-sm text-muted mt-0.5">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
    {children}
  </section>
);

export const DashboardEmpty = ({message}: {message: string}) => (
  <div className={`${dashboardWidgetClass} text-sm text-muted`}>{message}</div>
);

export const DashboardError = ({message}: {message: string}) => (
  <div className={`${dashboardWidgetClass} text-sm text-danger-600`}>{message}</div>
);

export type DashboardAttentionItem = {
  id: string;
  severity: "critical" | "warning" | "pending";
  title: string;
  detail?: string;
  href?: string;
};

export const DashboardAttentionList = ({
  items,
  empty,
}: {
  items: DashboardAttentionItem[];
  empty: string;
}) => {
  const {t} = useTranslation("common");
  if (items.length === 0) {
    return <DashboardEmpty message={empty} />;
  }

  const severityLabel = (severity: DashboardAttentionItem["severity"]) => {
    if (severity === "critical") return t("dashboard.critical", {defaultValue: "Critical"});
    if (severity === "warning") return t("dashboard.warning", {defaultValue: "Attention"});
    return t("dashboard.pending", {defaultValue: "Pending"});
  };

  return (
    <div className="border border-border divide-y divide-border bg-surface min-w-0 rounded-lg overflow-hidden">
      {items.map((item) => {
        const body = (
          <div className="flex items-start justify-between gap-3 px-3 py-3">
            <div className="min-w-0">
              <div className="font-medium text-foreground truncate">{item.title}</div>
              {item.detail ? <div className="text-sm text-muted mt-0.5">{item.detail}</div> : null}
            </div>
            <span
              className={`shrink-0 text-xs font-medium ${
                item.severity === "critical"
                  ? "text-danger-600"
                  : item.severity === "warning"
                    ? "text-warning-700"
                    : "text-muted"
              }`}
            >
              {severityLabel(item.severity)}
            </span>
          </div>
        );
        return item.href ? (
          <Link key={item.id} to={item.href} className="block hover:bg-surface-elevated">
            {body}
          </Link>
        ) : (
          <div key={item.id}>{body}</div>
        );
      })}
    </div>
  );
};
