import useApi, {SettingsData} from "@/api/db/use.api.ts";
import {Tables} from "@/api/db/tables.ts";
import {useMemo, useState} from "react";
import {useTranslation} from "react-i18next";
import {createColumnHelper} from "@tanstack/react-table";
import {Button} from "@/components/common/input/button.tsx";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faPencil, faPlus} from "@fortawesome/free-solid-svg-icons";
import {InventoryItem} from "@/api/model/inventory_item.ts";
import {TableComponent} from "@/components/common/table/table.tsx";
import {InventoryItemForm} from "@/components/inventory/items/form.tsx";
import {DataImportModal} from "@/components/common/data-import/data-import-modal.tsx";
import {AiSparklesIcon} from "@/components/common/icons/ai-sparkles.tsx";
import {createInventoryItemImportConfig} from "@/components/inventory/items/item.import.config.ts";
import {useDB} from "@/api/db/db.ts";
import {getReorderLevelForStore} from "@/utils/inventory.ts";
import {IconTooltipButton} from "@/components/common/input/icon.tooltip.button.tsx";
import {DeleteConfirm} from "@/components/common/table/delete.confirm.tsx";
import {deleteInventoryItem} from "@/lib/inventory/item.delete.ts";

export const InventoryItems = () => {
  const {t} = useTranslation(["inventory", "common", "toast"]);
  const loadHook = useApi<SettingsData<InventoryItem>>(
    Tables.inventory_items,
    ["deleted_at = none"],
    [],
    0,
    10,
    ["category", "suppliers", "locations", "stores"]
  );
  const db = useDB();

  const [data, setData] = useState<InventoryItem>();
  const [formModal, setFormModal] = useState(false);
  const [importModal, setImportModal] = useState(false);

  const smartImportConfig = useMemo(
    () => createInventoryItemImportConfig({db, t}),
    [db, t]
  );

  const columnHelper = createColumnHelper<InventoryItem>();

  const columns: any = [
    columnHelper.accessor("name", {
      header: t("columns.name"),
    }),
    columnHelper.accessor("code", {
      header: t("columns.code"),
    }),
    columnHelper.accessor((row) => row.category?.name ?? "", {
      id: "category",
      header: t("columns.category"),
      meta: {filterField: "category.name"},
    }),
    columnHelper.accessor("uom", {
      header: t("columns.uom"),
    }),
    columnHelper.accessor("price", {
      header: t("columns.price"),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("average_price", {
      header: t("columns.averagePrice"),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("reorder_levels", {
      header: t("columns.reorderLevels"),
      enableColumnFilter: false,
      cell: (info) => {
        const item = info.row.original;
        const locs = item.locations ?? item.stores ?? [];
        const tags = locs
          .map((loc) => {
            const level = getReorderLevelForStore(item, loc.id);
            return level > 0 ? `${loc.name}: ${level}` : null;
          })
          .filter(Boolean);

        if (tags.length === 0) {
          return <span className="text-muted">-</span>;
        }

        return (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag, index) => (
              <span className="tag" key={index}>
                {tag}
              </span>
            ))}
          </div>
        );
      },
    }),
    columnHelper.accessor("item_types", {
      header: t("itemType.label"),
      meta: {
        searchPredicate:
          `array::any(item_types ?? [], |$t| string::lowercase($t ?? '') contains $q)`,
      },
    }),
    columnHelper.accessor((row) => row.locations ?? row.stores ?? [], {
      id: "locations",
      header: t("tabs.locations"),
      meta: {
        searchPredicate:
          `array::any(locations ?? stores ?? [], |$loc| string::lowercase($loc.name ?? '') contains $q)`,
      },
      cell: (info) => (
        <div className="flex flex-wrap gap-2">
          {info.getValue()?.map((loc, index) => (
            <span className="tag" key={loc.id ?? index}>
              {loc.name}
            </span>
          ))}
        </div>
      ),
    }),
    columnHelper.accessor("suppliers", {
      header: t("tabs.suppliers"),
      meta: {
        searchPredicate:
          `array::any(suppliers ?? [], |$s| string::lowercase($s.name ?? '') contains $q)`,
      },
      cell: (info) => (
        <div className="flex flex-wrap gap-2">
          {info.getValue()?.map((item, index) => (
            <span className="tag" key={item.id ?? index}>
              {item.name}
            </span>
          ))}
        </div>
      ),
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      enableColumnFilter: false,
      cell: (info) => {
        return (
          <div className="flex gap-3 items-center">
            <IconTooltipButton
              label={t("common:actions.edit")}
              variant="primary"
              onClick={() => {
                setData(info.row.original);
                setFormModal(true);
              }}
            >
              <FontAwesomeIcon icon={faPencil} />
            </IconTooltipButton>
            <div className="separator"></div>
            <DeleteConfirm
              title={t("delete.itemTitle", {
                name: info.row.original.name,
                defaultValue: "Delete {{name}}",
              })}
              message={t("delete.itemMessage", {
                name: info.row.original.name,
                defaultValue:
                  "If this item is unused it will be removed. If it is only on dish recipes, those recipe lines are removed too. If it has stock history or documents, it will be deactivated instead.",
              })}
              onConfirm={() =>
                deleteInventoryItem({
                  db,
                  id: String(info.row.original.id),
                  entityLabel: info.row.original.name,
                  onAfter: () => loadHook.fetchData(),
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
            key="add"
            variant="primary"
            onClick={() => {
              setFormModal(true);
            }}
            icon={faPlus}
          >
            {" "}
            Item
          </Button>,
          <Button
            key="import"
            variant="primary"
            onClick={() => {
              setImportModal(true);
            }}
          >
            <span className="mr-2">
              <AiSparklesIcon />
            </span>
            {t("common:actions.smartImport", {defaultValue: "AI Import"})}
          </Button>,
        ]}
      />

      {formModal && (
        <InventoryItemForm
          open={true}
          onClose={() => {
            setFormModal(false);
            setData(undefined);
            loadHook.fetchData();
          }}
          data={data}
        />
      )}

      {importModal && (
        <DataImportModal
          isOpen
          onClose={() => {
            setImportModal(false);
            loadHook.fetchData();
          }}
          config={smartImportConfig}
          title={t("forms.smartImportItemsTitle", {defaultValue: "AI Import items"})}
          enableImportModes
          defaultMatchFields={["code"]}
          onExport={async () => {
            const [items] = await db.query(
              `SELECT * FROM ${Tables.inventory_items} WHERE deleted_at = none FETCH category, suppliers, locations, stores`
            );
            return (items as InventoryItem[]).map((item) => {
              const locs = item.locations ?? item.stores ?? [];
              return {
                name: item.name ?? "",
                code: item.code ?? "",
                category: item.category?.name ?? "",
                uom: item.uom ?? "",
                price: String(item.price ?? ""),
                average_price: String(item.average_price ?? ""),
                locations: locs.map((l) => l.name).join(","),
                suppliers: (item.suppliers ?? []).map((s) => s.name).join(","),
                item_types: (item.item_types ?? []).join(","),
                reorder_levels: locs
                  .map((loc) => {
                    const level = getReorderLevelForStore(item, loc.id);
                    return level > 0 ? `${loc.name}:${level}` : null;
                  })
                  .filter(Boolean)
                  .join(","),
              };
            });
          }}
          onDone={() => loadHook.fetchData()}
        />
      )}
    </>
  );
};
