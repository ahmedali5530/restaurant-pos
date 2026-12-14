import {useState} from "react";
import { useTranslation } from 'react-i18next';
import {createColumnHelper} from "@tanstack/react-table";
import useApi, {SettingsData} from "@/api/db/use.api.ts";
import {Tables} from "@/api/db/tables.ts";
import {InventoryPurchaseReturn} from "@/api/model/inventory_purchase_return.ts";
import {TableComponent} from "@/components/common/table/table.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faFile, faPencil, faPlus, faPrint} from "@fortawesome/free-solid-svg-icons";
import {InventoryPurchaseReturnForm} from "@/components/inventory/purchase_returns/form.tsx";
import {InventoryPurchaseReturnViewModal} from "@/components/inventory/purchase_returns/view.modal.tsx";
import {inventoryPrintUrl} from "@/routes/posr.ts";
import {DeleteConfirm} from "@/components/common/table/delete.confirm.tsx";
import {useDB} from "@/api/db/db.ts";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {formatDateTime} from "@/lib/datetime.ts";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { purchaseReturnListTotal } from "@/lib/inventory/document.list.total.ts";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";

export const InventoryPurchaseReturns = () => {
  const { t } = useTranslation(['inventory', 'common']);
  const db = useDB();
  const { protectAction } = useSecurity();
  const loadHook = useApi<SettingsData<InventoryPurchaseReturn>>(
    Tables.inventory_purchase_returns,
    [],
    ["created_at DESC"],
    0,
    10,
    ["purchase", "purchase.supplier", "purchase.items", "purchase.items.item", "items", "items.item", "items.purchase_item", "items.purchase_item.location", "items.purchase_item.supplier", "items.location", "items.supplier", "created_by"]
  );

  const [data, setData] = useState<InventoryPurchaseReturn>();
  const [formModal, setFormModal] = useState(false);
  const [viewReturn, setViewReturn] = useState<InventoryPurchaseReturn | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  const columnHelper = createColumnHelper<InventoryPurchaseReturn>();

  const columns: any = [
    columnHelper.accessor("invoice_number", {
      header: t('columns.invoiceNumber')
    }),
    columnHelper.accessor(row => row.purchase?.invoice_number ?? "", {
      id: "purchase",
      header: t('columns.purchaseInvoice'),
      meta: {filterField: "purchase.invoice_number"},
    }),
    columnHelper.accessor("created_at", {
      header: t('columns.createdAt'),
      enableColumnFilter: false,
      cell: info => info.getValue() ? formatDateTime(info.getValue() as any) : ""
    }),
    columnHelper.accessor("items", {
      header: t('tabs.items'),
      meta: {
        searchPredicate:
          `array::any(items ?? [], |$var| string::lowercase($var.item.name ?? '') contains $q)`,
      },
      cell: info => (
        <div className="flex flex-wrap gap-2">
          {info.getValue()?.slice(0, 5)?.map((item, index) => (
            <span key={item.id ?? index} className="tag">
              {item.item?.name}-{item.item?.code} × {formatInventoryNumber(item.quantity)}
            </span>
          ))}
        </div>
      )
    }),
    columnHelper.accessor(row => purchaseReturnListTotal(row.items), {
      id: "total",
      header: t('columns.total'),
      enableColumnFilter: false,
      cell: info => withInventoryCurrency(info.getValue()),
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t('columns.actions'),
      enableSorting: false,
      enableColumnFilter: false,
      cell: (info) => {
        const row = info.row.original;
        return (
          <div className="flex gap-2">
            <IconTooltipButton label={t('common:actions.view')}
              variant="secondary"
             
              onClick={() => {
                setViewReturn(row);
                setViewModalOpen(true);
              }}
            >
              <FontAwesomeIcon icon={faFile}/>
            </IconTooltipButton>
            <IconTooltipButton label={t('print.printReceipt')}
              variant="secondary"
             
             
              onClick={() => window.open(inventoryPrintUrl("purchase-return", String(row.id)), "_blank")}
            >
              <FontAwesomeIcon icon={faPrint}/>
            </IconTooltipButton>
            <IconTooltipButton label={t('common:actions.edit')}
              variant="primary"
              onClick={() => {
                protectAction(() => {
                  setData(row);
                  setFormModal(true);
                }, {
                  module: 'inventory.purchase_returns.update',
                  description: t('security.editPurchaseReturns'),
                });
              }}
            >
              <FontAwesomeIcon icon={faPencil}/>
            </IconTooltipButton>
            <DeleteConfirm
              message={`Do you want to delete purchase return #${row.invoice_number}?`}
              onConfirm={() =>
                protectAction(async () => {
                  await db.delete(row.id);
                  await db.query(
                    `DELETE FROM ${Tables.inventory_purchase_return_items} WHERE purchase_return = $id`,
                    {id: row.id},
                  );
                  loadHook.fetchData();
                }, {
                  module: 'inventory.purchase_returns.delete',
                  description: t('security.deletePurchaseReturns'),
                })
              }
            />
          </div>
        );
      },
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
            key="purchase-return-create"
            variant="primary"
            onClick={() => {
              setFormModal(true);
            }}
            icon={faPlus}
          >
            Purchase return
          </Button>
        ]}
        defaultSort={[
          {id: 'invoice_number', desc: true}
        ]}
      />

      {formModal && (
        <InventoryPurchaseReturnForm
          open={true}
          data={data}
          onClose={() => {
            setFormModal(false);
            setData(undefined);
            loadHook.fetchData();
          }}
        />
      )}

      {viewModalOpen && (
        <InventoryPurchaseReturnViewModal
          open={viewModalOpen}
          purchaseReturn={viewReturn}
          onClose={() => {
            setViewModalOpen(false);
            setViewReturn(null);
          }}
        />
      )}
    </>
  );
};

