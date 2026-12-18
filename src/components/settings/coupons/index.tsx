import { useState } from "react";
import { Tables } from "@/api/db/tables.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { createColumnHelper } from "@tanstack/react-table";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPencil, faPlus } from "@fortawesome/free-solid-svg-icons";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Coupon } from "@/api/model/coupon.ts";
import { CouponForm } from "@/components/settings/coupons/coupon.form.tsx";
import {DeleteConfirm} from "@/components/common/table/delete.confirm.tsx";
import {useDB} from "@/api/db/db.ts";
import {useTranslation} from 'react-i18next';
import {executeSettingsDelete} from "@/lib/settings-delete.service.ts";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {getAccessRuleChildLabel} from "@/lib/access.rules.i18n.ts";
import { HqCatalogBaseOnlyAction } from '@/components/settings/hq_catalog_base_only_action.tsx';
import { useHqCatalogListScope } from '@/hooks/useHqCatalogListScope.ts';

export const AdminCoupons = () => {
  const { t } = useTranslation(['admin', 'common', 'toast']);
  const loadHook = useApi<SettingsData<Coupon>>(Tables.coupons, ['deleted_at = none']);
  const db = useDB();
  const { protectAction } = useSecurity();

  const [data, setData] = useState<Coupon>();
  const [formModal, setFormModal] = useState(false);

  const columnHelper = createColumnHelper<Coupon>();

  const columns: any = [
    columnHelper.accessor("code", {
      header: t('columns.code'),
    }),
    columnHelper.accessor("description", {
      header: t('columns.description'),
    }),
    columnHelper.accessor("coupon_type", {
      header: "Type",
    }),
    columnHelper.accessor("discount_type", {
      header: t('columns.discountType'),
    }),
    columnHelper.accessor("discount_value", {
      header: t('columns.value'),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("min_order_amount", {
      header: t('columns.minOrder'),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("max_discount_amount", {
      header: t('columns.maxDiscount'),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("usage_limit", {
      header: t('columns.usageLimit'),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("usage_limit_per_user", {
      header: t('columns.perUserLimit'),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("used_count", {
      header: t('columns.used'),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("stackable", {
      header: t('columns.stackable'),
      enableColumnFilter: false,
      cell: (info) => (info.getValue() ? "Yes" : "No"),
    }),
    columnHelper.accessor("first_order_only", {
      header: t('columns.firstOrderOnly'),
      enableColumnFilter: false,
      cell: (info) => (info.getValue() ? "Yes" : "No"),
    }),
    columnHelper.accessor("priority", {
      header: "Priority",
      enableColumnFilter: false,
    }),
    columnHelper.accessor("is_active", {
      header: "Active",
      enableColumnFilter: false,
      cell: (info) => (info.getValue() ? "Yes" : "No"),
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t('columns.actions'),
      enableSorting: false,
      enableColumnFilter: false,
      cell: (info) => {
        return (
          <div className="flex gap-3 items-center">
            <IconTooltipButton label={t('common:actions.edit')}
              variant="primary"
              onClick={() => {
                protectAction(() => {
                  setData(info.row.original);
                  setFormModal(true);
                }, {
                  module: 'admin.coupons.update',
                  description: getAccessRuleChildLabel('admin.coupons.update'),
                });
              }}
            ><FontAwesomeIcon icon={faPencil} /></IconTooltipButton>
            <div className="separator"></div>
            <DeleteConfirm
              message={t('delete.coupon', { code: info.row.original.code })}
              onConfirm={() => protectAction(() => deleteItem(info.row.original.id), {
                module: 'admin.coupons.delete',
                description: getAccessRuleChildLabel('admin.coupons.delete'),
              })}
            />
          </div>
        );
      },
    }),
  ];

  const deleteItem = async (id: string) => {
    await executeSettingsDelete({
      db,
      id,
      entityLabel: t('entities.coupon'),
      forceDeactivate: true,
      usageChecks: [
        {
          query: `SELECT count() AS count FROM ${Tables.order_coupons} WHERE coupon = $idRecord GROUP ALL`
        },
        {
          query: `SELECT count() AS count FROM ${Tables.coupon_redemptions} WHERE coupon = $idRecord GROUP ALL`
        }
      ],
      onAfter: async () => {
        loadHook.fetchData();
      }
    });
  };

  return (
    <>
      <TableComponent
        columns={columns}
        loaderHook={loadHook}
        loaderLineItems={columns.length}
        buttons={[
          <HqCatalogBaseOnlyAction><Button
            variant="primary"
            data-testid="admin-add-coupons"
            onClick={() => {
              protectAction(() => {
                setData(undefined);
                setFormModal(true);
              }, {
                module: 'admin.coupons.create',
                description: getAccessRuleChildLabel('admin.coupons.create'),
              });
            }}
            icon={faPlus}
            key="new-coupon"
          >
            Coupon
          </Button></HqCatalogBaseOnlyAction>,
        ]}
      />

      {formModal && (
        <CouponForm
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

  useHqCatalogListScope(loadHook);
};

