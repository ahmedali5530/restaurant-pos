import {useTranslation} from "react-i18next";
import {Modal} from "@/components/common/react-aria/modal.tsx";
import type {Customer} from "@/api/model/customer.ts";
import type {CustomerAnalyticsRow} from "@/api/reports/sales/customers.ts";
import {formatDateTime} from "@/lib/datetime.ts";
import {formatNumber, withCurrency} from "@/lib/utils.ts";

type Props = {
  open: boolean;
  customer: CustomerAnalyticsRow | null;
  profile?: Customer | null;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
};

const Kpi = ({label, value}: {label: string; value: string}) => (
  <div className="rounded-lg border border-border bg-surface px-3 py-2">
    <div className="text-xs font-medium text-muted">{label}</div>
    <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">{value}</div>
  </div>
);

const ProfileField = ({label, value}: {label: string; value: string}) => (
  <div>
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="text-sm text-foreground">{value}</dd>
  </div>
);

const groupNames = (groups: Customer["groups"]) =>
  (groups ?? [])
    .map((group) => (typeof group === "object" ? (group.name || group.slug || String(group.id)) : String(group)))
    .filter(Boolean)
    .join(", ");

export const CustomerAnalyticsDossier = ({open, customer, profile, loading, error, onClose}: Props) => {
  const {t} = useTranslation(["loyalty", "reports", "common"]);
  const titleName = customer?.name || profile?.name;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={titleName ? t("loyalty:analytics.title", {name: titleName}) : t("loyalty:analytics.action")}
      size="xl"
      testId="customer-analytics-dossier"
    >
      <div className="flex flex-col gap-4">
        {profile && (
          <section className="card" data-testid="customer-analytics-profile">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ProfileField label={t("loyalty:columns.name")} value={profile.name || "—"} />
              <ProfileField
                label={t("loyalty:columns.phone")}
                value={profile.phone != null && String(profile.phone) ? String(profile.phone) : "—"}
              />
              <ProfileField label={t("loyalty:columns.email")} value={profile.email || "—"} />
              <ProfileField label={t("loyalty:columns.address")} value={profile.address || "—"} />
              <ProfileField
                label={t("loyalty:columns.points")}
                value={profile.points != null ? formatNumber(profile.points, 0) : "—"}
              />
              <ProfileField label={t("loyalty:columns.card")} value={profile.card_number || "—"} />
              <ProfileField label={t("loyalty:columns.groups")} value={groupNames(profile.groups) || "—"} />
              <ProfileField
                label={t("loyalty:forms.marketingOptIn")}
                value={profile.marketing_opt_in ? t("common:actions.yes") : t("common:actions.no")}
              />
            </dl>
          </section>
        )}
        {loading ? (
          <p className="py-8 text-center text-sm text-muted">{t("common:loading")}</p>
        ) : error ? (
          <p className="py-8 text-center text-sm text-danger">{error}</p>
        ) : !customer ? (
          <p className="py-8 text-center text-sm text-muted">{t("loyalty:analytics.empty")}</p>
        ) : (
          <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Kpi label={t("loyalty:analytics.orders")} value={formatNumber(customer.orderCount, 0)} />
            <Kpi label={t("loyalty:analytics.sales")} value={withCurrency(customer.netSales)} />
            <Kpi label={t("loyalty:analytics.averageTicket")} value={withCurrency(customer.averageTicket)} />
            <Kpi
              label={t("loyalty:analytics.frequency")}
              value={t("loyalty:analytics.per30Days", {count: customer.ordersPer30Days})}
            />
            <Kpi
              label={t("loyalty:analytics.lastVisit")}
              value={customer.lastOrderAt ? formatDateTime(customer.lastOrderAt) : "—"}
            />
            <Kpi
              label={t("loyalty:analytics.daysBetween")}
              value={customer.averageDaysBetweenOrders != null ? formatNumber(customer.averageDaysBetweenOrders) : "—"}
            />
            <Kpi label={t("loyalty:analytics.topOrderType")} value={customer.topOrderType || "—"} />
            <Kpi label={t("loyalty:analytics.topDish")} value={customer.topDish || "—"} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="card">
              <h3 className="mb-4">{t("loyalty:analytics.orderTypes")}</h3>
              {customer.orderTypes.length === 0 ? (
                <p className="text-sm text-muted">{t("loyalty:analytics.noOrders")}</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted">
                      <th className="py-2 font-medium">{t("reports:filters.orderType")}</th>
                      <th className="py-2 text-right font-medium">{t("loyalty:analytics.orders")}</th>
                      <th className="py-2 text-right font-medium">{t("loyalty:analytics.sales")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customer.orderTypes.map((row) => (
                      <tr key={row.label} className="border-b border-border">
                        <td className="py-2">{row.label}</td>
                        <td className="py-2 text-right tabular-nums">{formatNumber(row.orders, 0)}</td>
                        <td className="py-2 text-right tabular-nums">{withCurrency(row.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="card">
              <h3 className="mb-4">{t("loyalty:analytics.topDishes")}</h3>
              {customer.topDishes.length === 0 ? (
                <p className="text-sm text-muted">{t("loyalty:analytics.noOrders")}</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted">
                      <th className="py-2 font-medium">{t("reports:columns.name")}</th>
                      <th className="py-2 text-right font-medium">{t("reports:columns.quantity")}</th>
                      <th className="py-2 text-right font-medium">{t("loyalty:analytics.sales")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customer.topDishes.map((row) => (
                      <tr key={row.name} className="border-b border-border">
                        <td className="py-2">{row.name}</td>
                        <td className="py-2 text-right tabular-nums">{formatNumber(row.quantity)}</td>
                        <td className="py-2 text-right tabular-nums">{withCurrency(row.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <section className="card">
            <h3 className="mb-4">{t("loyalty:analytics.recentOrders")}</h3>
            {customer.recentOrders.length === 0 ? (
              <p className="text-sm text-muted">{t("loyalty:analytics.noOrders")}</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted">
                    <th className="py-2 font-medium">{t("reports:columns.invoice")}</th>
                    <th className="py-2 font-medium">{t("reports:columns.date")}</th>
                    <th className="py-2 font-medium">{t("reports:filters.orderType")}</th>
                    <th className="py-2 text-right font-medium">{t("loyalty:analytics.sales")}</th>
                  </tr>
                </thead>
                <tbody>
                  {customer.recentOrders.map((row) => (
                    <tr key={row.id} className="border-b border-border">
                      <td className="py-2">{row.invoice}</td>
                      <td className="py-2">{formatDateTime(row.createdAt)}</td>
                      <td className="py-2">{row.orderType}</td>
                      <td className="py-2 text-right tabular-nums">{withCurrency(row.netSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          </>
        )}
      </div>
    </Modal>
  );
};
