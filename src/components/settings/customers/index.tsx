import { useState } from "react";
import { Tables } from "@/api/db/tables.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { createColumnHelper } from "@tanstack/react-table";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPencil, faPlus } from "@fortawesome/free-solid-svg-icons";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Customer } from "@/api/model/customer.ts";
import { CustomerForm } from "@/components/settings/customers/customer.form.tsx";
import { useTranslation } from "react-i18next";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

export const AdminCustomers = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const loadHook = useApi<SettingsData<Customer>>(Tables.customers, [], ["name asc"], 0, 99999);
  const { protectAction } = useSecurity();

  const [data, setData] = useState<Customer>();
  const [formModal, setFormModal] = useState(false);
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
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      enableColumnFilter: false,
      cell: (info) => (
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
