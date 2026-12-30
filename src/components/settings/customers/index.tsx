import { useRef, useState } from "react";
import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Tables } from "@/api/db/tables.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { createColumnHelper } from "@tanstack/react-table";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPencil, faPlus, faPrint } from "@fortawesome/free-solid-svg-icons";
import QRCode from "react-qr-code";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Customer } from "@/api/model/customer.ts";
import { CustomerForm } from "@/components/settings/customers/customer.form.tsx";
import { useTranslation } from "react-i18next";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";
import { escapePrintHtml, openPrintDocument } from "@/lib/print-window.ts";

export const AdminCustomers = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const loadHook = useApi<SettingsData<Customer>>(Tables.customers, [], ["name asc"], 0, 99999);
  const { protectAction } = useSecurity();

  const [data, setData] = useState<Customer>();
  const [formModal, setFormModal] = useState(false);
  const [printCard, setPrintCard] = useState<Customer | null>(null);
  const qrRef = useRef<HTMLDivElement | null>(null);
  const columnHelper = createColumnHelper<Customer>();

  const columns: any = [
    columnHelper.accessor("name", {
      header: t("columns.name"),
    }),
    columnHelper.accessor("phone", {
      header: t("columns.phone"),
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
      cell: (info) => info.getValue() ?? 0,
    }),
    columnHelper.accessor("card_number", {
      header: t("columns.card"),
      cell: (info) => info.getValue() || "—",
    }),
    columnHelper.accessor("tags", {
      header: t("columns.groups"),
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
