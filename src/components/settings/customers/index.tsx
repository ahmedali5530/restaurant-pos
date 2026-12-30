import { useMemo, useRef, useState } from "react";
import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Tables } from "@/api/db/tables.ts";
import { useDB } from "@/api/db/db.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { createColumnHelper } from "@tanstack/react-table";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChartColumn, faPencil, faPlus, faPrint } from "@fortawesome/free-solid-svg-icons";
import { CustomerAnalyticsDossier } from "@/components/customers/customer.analytics.dossier.tsx";
import { getCustomerSales, type CustomerAnalyticsRow } from "@/api/reports/sales/customers.ts";
import { recordIdToString } from "@/api/reports/shared/records.ts";
import QRCode from "react-qr-code";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Customer } from "@/api/model/customer.ts";
import { CustomerForm } from "@/components/settings/customers/customer.form.tsx";
import { useTranslation } from "react-i18next";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";
import { escapePrintHtml, openPrintDocument } from "@/lib/print-window.ts";
import { DataImportModal } from "@/components/common/data-import/data-import-modal.tsx";
import { AiSparklesIcon } from "@/components/common/icons/ai-sparkles.tsx";
import { createCustomerImportConfig } from "@/components/settings/customers/customer.import.config.ts";

export const AdminCustomers = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const loadHook = useApi<SettingsData<Customer>>(Tables.customers, [], ["name asc"], 0, 99999, ["groups"]);
  const db = useDB();
  const { protectAction } = useSecurity();

  const [data, setData] = useState<Customer>();
  const [formModal, setFormModal] = useState(false);
  const [importModal, setImportModal] = useState(false);
  const [printCard, setPrintCard] = useState<Customer | null>(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [analyticsCustomer, setAnalyticsCustomer] = useState<CustomerAnalyticsRow | null>(null);
  const smartImportConfig = useMemo(
    () => createCustomerImportConfig({ db, t }),
    [t],
  );
  const qrRef = useRef<HTMLDivElement | null>(null);
  const columnHelper = createColumnHelper<Customer>();

  const columns: any = [
    columnHelper.accessor("name", {
      header: t("columns.name"),
    }),
    columnHelper.accessor("phone", {
      header: t("columns.phone"),
      meta: { filterField: "<string>phone" },
      cell: (info) => info.getValue() ?? "—",
    }),
    columnHelper.accessor("email", {
      header: t("columns.email"),
      cell: (info) => info.getValue() || "—",
    }),
    columnHelper.accessor("address", {
      header: t("columns.address"),
      cell: (info) => info.getValue() || "—",
    }),
    columnHelper.accessor("points", {
      header: t("columns.points"),
      enableColumnFilter: false,
      cell: (info) => info.getValue() ?? 0,
    }),
    columnHelper.accessor("card_number", {
      header: t("columns.card"),
      cell: (info) => info.getValue() || "—",
    }),
    columnHelper.accessor("tags", {
      header: t("columns.groups"),
      enableColumnFilter: false,
      cell: (info) => (info.getValue() ?? []).join(", ") || "—",
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      enableColumnFilter: false,
      cell: (info) => (
        <div className="flex gap-1">
          <IconTooltipButton
            label={t("common:actions.edit")}
            variant="primary"
            onClick={() => {
              protectAction(() => {
                setData(info.row.original);
                setFormModal(true);
              }, {
                module: "loyalty.customers.update",
                description: getAccessRuleChildLabel("loyalty.customers.update"),
              });
            }}
          >
            <FontAwesomeIcon icon={faPencil} />
          </IconTooltipButton>
          <IconTooltipButton
            label={t("buttons.printCard")}
            variant="secondary"
            onClick={() => setPrintCard(info.row.original)}
          >
            <FontAwesomeIcon icon={faPrint} />
          </IconTooltipButton>
          <IconTooltipButton
            label={t("buttons.analytics")}
            variant="secondary"
            data-testid="loyalty-customer-analytics"
            onClick={() => {
              protectAction(() => {
                const customerId = recordIdToString(info.row.original.id);
                setAnalyticsOpen(true);
                setAnalyticsLoading(true);
                setAnalyticsError(null);
                setAnalyticsCustomer(null);
                void getCustomerSales(db, { customerId })
                  .then((result) => {
                    if (result.found) {
                      setAnalyticsCustomer(result.customer);
                    } else {
                      setAnalyticsError(t("analytics.empty"));
                    }
                  })
                  .catch((err) => {
                    setAnalyticsError(err instanceof Error ? err.message : t("analytics.empty"));
                  })
                  .finally(() => setAnalyticsLoading(false));
              }, {
                module: "loyalty.customers",
                alternateModule: "reports.customer_analytics",
                description: t("analytics.action"),
              });
            }}
          >
            <FontAwesomeIcon icon={faChartColumn} />
          </IconTooltipButton>
        </div>
      ),
    }),
  ];

  return (
    <>
      <TableComponent
        columns={columns}
        loaderHook={loadHook}
        loaderLineItems={columns.length}
        buttons={[
          <Button
            variant="primary"
            key="import-customers"
            data-testid="loyalty-import-customers"
            onClick={() => {
              protectAction(() => setImportModal(true), {
                module: "loyalty.customers.import",
                description: getAccessRuleChildLabel("loyalty.customers.import"),
              });
            }}
          >
            <span className="mr-2"><AiSparklesIcon /></span>
            {t("buttons.smartImport")}
          </Button>,
          <Button
            variant="primary"
            data-testid="loyalty-add-customers"
            onClick={() => {
              protectAction(() => {
                setData(undefined);
                setFormModal(true);
              }, {
                module: "loyalty.customers.create",
                description: getAccessRuleChildLabel("loyalty.customers.create"),
              });
            }}
            icon={faPlus}
            key="new-customer"
          >
            {t("buttons.customer")}
          </Button>,
        ]}
      />

      {importModal && (
        <DataImportModal
          isOpen
          onClose={() => setImportModal(false)}
          config={smartImportConfig}
          title={t("forms.smartImportCustomersTitle")}
          enableImportModes
          defaultMatchFields={["card_number", "phone"]}
          onExport={async () => {
            const [rows] = await db.query(`SELECT * FROM ${Tables.customers} ORDER BY name FETCH groups`);
            return (Array.isArray(rows) ? rows : []).map((row: Customer) => ({
              id: String(row.id ?? ""),
              name: row.name ?? "",
              phone: row.phone != null ? String(row.phone) : "",
              email: row.email ?? "",
              address: row.address ?? "",
              card_number: row.card_number ?? "",
              groups: (Array.isArray(row.groups) ? row.groups : [])
                .map((group) => typeof group === "object" ? (group.name || group.slug || String(group.id)) : String(group))
                .join("|"),
              marketing_opt_in: row.marketing_opt_in ? "true" : "false",
              points: String(row.points ?? 0),
            }));
          }}
          onDone={() => loadHook.fetchData()}
        />
      )}

      {printCard && (
        <Modal open={Boolean(printCard)} onClose={() => setPrintCard(null)} title={t("buttons.printCard")}>
          <div className="flex flex-col items-center gap-3">
            <strong>{printCard.name}</strong>
            <div className="rounded-lg bg-white p-3" ref={qrRef}>
              <QRCode value={`LOYALTY:${printCard.card_number || printCard.id}`} size={160} />
            </div>
            <div>{printCard.card_number || "—"}</div>
            <Button
              variant="primary"
              icon={faPrint}
              onClick={() => {
                const svg = qrRef.current?.innerHTML ?? "";
                openPrintDocument(`<!doctype html><html><head><meta charset="utf-8"><title>${escapePrintHtml(t("buttons.printCard"))}</title></head><body style="font-family:sans-serif;text-align:center;padding:24px"><h2>${escapePrintHtml(printCard.name || "")}</h2>${svg}<p>${escapePrintHtml(printCard.card_number || "")}</p><script>window.onload=function(){window.focus();window.print();}</script></body></html>`);
              }}
            >
              {t("buttons.printCard")}
            </Button>
          </div>
        </Modal>
      )}

      <CustomerAnalyticsDossier
        open={analyticsOpen}
        customer={analyticsCustomer}
        loading={analyticsLoading}
        error={analyticsError}
        onClose={() => {
          setAnalyticsOpen(false);
          setAnalyticsCustomer(null);
          setAnalyticsError(null);
        }}
      />

      {formModal && (
        <CustomerForm
          open={formModal}
          data={data}
          onClose={() => {
            setFormModal(false);
            setData(undefined);
            loadHook.fetchData();
          }}
        />
      )}
    </>
  );
};
