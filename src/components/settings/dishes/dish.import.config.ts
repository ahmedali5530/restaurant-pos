import {Tables} from "@/api/db/tables.ts";
import type {
  ImportConfiguration,
  ImportDbLike,
  ImportField,
  ImportRecord,
  ResolvedReference,
} from "@/lib/data-import/types.ts";
import {toRecordId} from "@/lib/utils.ts";
import {
  assertCsvMatchValues,
  buildMatchConditions,
  findCsvImportMatches,
  writeCsvImportRow,
} from "@/utils/csv-import.ts";
import {fetchNextSequentialNumber} from "@/utils/recordNumbers.ts";
import {nowSurrealDateTime} from "@/lib/datetime.ts";
import {fetchNextDishPriority, isBlankPriority} from "@/lib/menu-priority.ts";
import {
  normalizeExtraBarcodes,
  queryBarcodeCollisions,
} from "@/lib/quick-order-scan.ts";

type TFunc = (key: string, options?: any) => string;

type CreateDishImportConfigOptions = {
  db: ImportDbLike;
  t: TFunc;
};

/**
 * Dish/menu-item import configuration for the generic DataImportModal.
 * Linked records (e.g. categories) are created via lookup.strategy + createDefaults
 * in the shared engine — not dish-specific create helpers.
 */
export function createDishImportConfig({
  db,
  t,
}: CreateDishImportConfigOptions): ImportConfiguration {
  let numberSeq: number | null = null;

  const ensureNumber = async (current: any): Promise<string> => {
    const existing = current === null || current === undefined ? "" : String(current).trim();
    if (existing) return existing;
    if (numberSeq === null) {
      numberSeq = await fetchNextSequentialNumber(db as any, Tables.dishes, "number");
    }
    const next = String(numberSeq);
    numberSeq += 1;
    return next;
  };

  const fields: ImportField[] = [
    {
      name: "id",
      label: t("admin:columns.id", {defaultValue: "ID"}),
      type: "string",
      optional: true,
      aliases: ["ID", "Dish ID", "Record ID"],
      description: "Existing dish record id (menu_item:…). Prefer for updates when numbers can duplicate.",
    },
    {
      name: "name",
      label: t("admin:columns.name"),
      type: "string",
      required: true,
      aliases: ["Name", "Dish", "Item", "Product", "Menu Item"],
      description: "Product or dish name",
    },
    {
      name: "number",
      label: t("admin:columns.number"),
      type: "string",
      aliases: ["Number", "No", "Code", "SKU", "#"],
      description: "Internal item number; leave blank to auto-assign",
    },
    {
      name: "barcode",
      label: t("admin:columns.barcode", {defaultValue: "Barcode"}),
      type: "string",
      optional: true,
      aliases: ["Barcode", "UPC", "EAN", "GTIN", "Bar Code"],
      description: "Primary barcode / UPC / EAN for Quick Order scanning",
    },
    {
      name: "barcodes",
      label: t("admin:columns.extraBarcodes", {defaultValue: "Extra barcodes"}),
      type: "string",
      optional: true,
      aliases: ["Extra barcodes", "Barcodes", "Alt barcodes", "Case barcode"],
      description: "Additional barcodes separated by semicolon or comma",
    },
    {
      name: "available",
      label: t("admin:columns.available", {defaultValue: "Available"}),
      type: "boolean",
      optional: true,
      defaultValue: true,
      aliases: ["Available", "In Stock", "Sellable", "Active"],
      description: "Whether the dish can be sold (false = sold out)",
    },
    {
      name: "ask_quantity",
      label: t("admin:columns.askQuantity", {defaultValue: "Ask quantity"}),
      type: "boolean",
      optional: true,
      defaultValue: false,
      aliases: ["Ask quantity", "Ask qty", "Prompt quantity", "Qty prompt"],
      description: "When true, Menu/Quick Order ask for quantity after scan or tap",
    },
    {
      name: "available_qty",
      label: t("admin:columns.availableQty", {defaultValue: "Sale limit"}),
      type: "number",
      optional: true,
      aliases: ["Sale limit", "Available qty", "Stock count", "Limit"],
      description: "Optional sale count; leave blank for unlimited",
    },
    {
      name: "priority",
      label: t("admin:columns.priority"),
      type: "number",
      optional: true,
      aliases: ["Priority", "Sort", "Order"],
      description: "Display sort priority; blank uses the next priority in the category",
    },
    {
      name: "price",
      label: t("admin:columns.salePrice"),
      type: "number",
      required: true,
      aliases: ["Price", "Sale Price", "Sale", "Amount", "Cost to customer"],
      description: "Sale price as a number",
    },
    {
      name: "cost",
      label: t("admin:columns.costPrice"),
      type: "number",
      defaultValue: 0,
      aliases: ["Cost", "Cost Price", "COGS"],
      description: "Cost price; default 0 if missing",
    },
    {
      name: "categories",
      label: t("admin:columns.categories"),
      type: "reference[]",
      required: true,
      aliases: ["Category", "Categories", "Section", "Group"],
      description: "Menu category name(s)",
      lookup: {
        table: Tables.categories,
        searchFields: ["name"],
        strategy: "create",
        createDefaults: {
          priority: 0,
          show_in_menu: true,
        },
      },
    },
    {
      name: "workflow",
      label: "Workflow",
      type: "reference",
      optional: true,
      aliases: ["Workflow"],
      description: "Kitchen workflow name for multi-stage routing",
      lookup: {
        table: Tables.workflows,
        searchFields: ["name"],
        strategy: "case_insensitive",
      },
    },
    {
      name: "stage_overrides",
      label: "Stage overrides",
      type: "string",
      optional: true,
      aliases: ["Stage overrides", "Overrides"],
      description: "JSON object mapping workflow stage name to kitchen name",
    },
  ];

  return {
    id: "dishes",
    entityLabel: t("admin:buttons.dish", {defaultValue: "Dish"}),
    shape: "records",
    fields,
    matchFields: ["number"],
    defaultMode: "create",
    db,
    extractionInstructions: [
      "Extract all products / dishes / menu items from this menu document.",
      "Return one structured record per product.",
      "Map product names to `name`, prices to `price`, and section/category headings to `categories`.",
      "If a section header applies to multiple items below it, use that section as the category for those items.",
      "Do not invent missing prices or names. Use null when unknown.",
      "Ignore modifiers, extras, taxes, and allergen notes unless they are clearly priced as separate products.",
    ].join(" "),
    onImportRow: async (record: ImportRecord, ctx) => {
      const values = record.values;
      const name = String(values.name ?? "").trim();
      if (!name) {
        throw new Error(t("validation:required"));
      }

      const number = await ensureNumber(values.number);
      const barcodeRaw =
        values.barcode === null || values.barcode === undefined
          ? ""
          : String(values.barcode).trim();
      const barcodesRaw =
        values.barcodes === null || values.barcodes === undefined
          ? ""
          : String(values.barcodes).trim();
      const extraBarcodes = normalizeExtraBarcodes(
        barcodesRaw
          ? barcodesRaw.split(/[;,]/).map((part) => part.trim())
          : [],
        barcodeRaw,
      );
      const priorityMissing = isBlankPriority(values.priority);
      const priority = priorityMissing ? Number.NaN : Number(values.priority);
      const price = Number(values.price);
      const cost = Number(values.cost ?? 0);

      if (!Number.isFinite(price)) {
        throw new Error(t("validation:mustBeNumber"));
      }

      const categoryRefs = (values.categories as ResolvedReference[]) || [];
      if (categoryRefs.length === 0) {
        throw new Error(t("toast:admin.invalidCategories"));
      }

      const categoryIds = categoryRefs.map((ref) => {
        if (!ref.id) {
          throw new Error(
            t("common:dataImport.unresolvedCategory", {name: ref.label || ""})
          );
        }
        return toRecordId(ref.id);
      });

      const idRaw = String(values.id ?? "").trim();

      const rowData: Record<string, string> = {
        name,
        number,
        priority: priorityMissing ? "" : String(priority),
        price: String(price),
        cost: String(cost),
      };
      if (idRaw) {
        rowData.id = idRaw;
      }
      if (barcodeRaw) {
        rowData.barcode = barcodeRaw;
      }

      // Updates: prefer unique id; otherwise require number (name used to disambiguate).
      const updateMatchFields = idRaw
        ? ["id"]
        : (ctx.matchFields?.length ? ctx.matchFields : ["number"]);
      if (ctx.mode !== "create") {
        assertCsvMatchValues(rowData, updateMatchFields, (field) =>
          t("common:csvImport.emptyMatchValue", {field})
        );
      } else {
        assertCsvMatchValues(rowData, ctx.matchFields, (field) =>
          t("common:csvImport.emptyMatchValue", {field})
        );
      }

      const availableRaw = values.available;
      const available =
        availableRaw === false ||
        availableRaw === "false" ||
        availableRaw === 0 ||
        availableRaw === "0"
          ? false
          : true;
      const askQtyRaw = values.ask_quantity;
      const askQuantity =
        askQtyRaw === true ||
        askQtyRaw === "true" ||
        askQtyRaw === 1 ||
        askQtyRaw === "1";
      const qtyRaw = values.available_qty;
      const availableQty =
        qtyRaw === null || qtyRaw === undefined || qtyRaw === ""
          ? null
          : Number(qtyRaw);

      let resolvedPriority = Number.isFinite(priority) ? priority : 0;
      if (ctx.mode === "create" && priorityMissing) {
        resolvedPriority = await fetchNextDishPriority(db, categoryIds);
      } else if (ctx.mode !== "create" && priorityMissing) {
        resolvedPriority = Number.NaN;
      }

      const dishData: any = {
        name,
        number,
        barcode: barcodeRaw || null,
        barcodes: extraBarcodes.length ? extraBarcodes : null,
        price,
        cost: Number.isFinite(cost) ? cost : 0,
        categories: categoryIds,
        available,
        ask_quantity: askQuantity,
        available_qty: availableQty != null && Number.isFinite(availableQty) ? availableQty : null,
        available_qty_set_at:
          availableQty != null && Number.isFinite(availableQty)
            ? nowSurrealDateTime()
            : null,
      };

      if (Number.isFinite(resolvedPriority) || ctx.mode === "create") {
        dishData.priority = Number.isFinite(resolvedPriority) ? resolvedPriority : 0;
      }

      const workflowRef = values.workflow as ResolvedReference | undefined;
      if (workflowRef?.id) {
        dishData.workflow = toRecordId(workflowRef.id);
        const overridesRaw = String(values.stage_overrides ?? "").trim();
        if (overridesRaw) {
          let overrideMap: Record<string, string>;
          try {
            overrideMap = JSON.parse(overridesRaw) as Record<string, string>;
          } catch {
            throw new Error("Invalid stage_overrides JSON");
          }
          const [stages] = await db.query(
            `SELECT id, name, kitchen FROM ${Tables.workflow_stages} WHERE workflow = $wf FETCH kitchen`,
            {wf: toRecordId(workflowRef.id)},
          );
          const stageOverrides: Record<string, unknown> = {};
          for (const [stageName, kitchenName] of Object.entries(overrideMap)) {
            const stage = (stages ?? []).find((s: any) =>
              String(s.name ?? "").toLowerCase() === stageName.toLowerCase(),
            );
            const kitchen = (stages ?? []).find((s: any) =>
              String(s.kitchen?.name ?? "").toLowerCase() === String(kitchenName).toLowerCase(),
            )?.kitchen;
            if (stage?.id && kitchen?.id) {
              stageOverrides[String(stage.id)] = toRecordId(kitchen.id);
            }
          }
          dishData.stage_overrides = Object.keys(stageOverrides).length > 0 ? stageOverrides : null;
        } else {
          dishData.stage_overrides = null;
        }
      } else if (values.workflow === null || values.workflow === "") {
        dishData.workflow = null;
        dishData.stage_overrides = null;
      }

      let existing: Array<{id: any}> = [];
      if (ctx.mode !== "create") {
        if (idRaw) {
          existing = await findCsvImportMatches(db, Tables.dishes, [
            {column: "id", value: toRecordId(idRaw)},
          ]);
        } else {
          const conditions = buildMatchConditions(rowData, updateMatchFields, (field, value) => {
            if (field === "price") {
              return {column: "price", value: Number(value)};
            }
            if (field === "cost") {
              return {column: "cost", value: Number(value)};
            }
            if (field === "priority") {
              return {column: "priority", value: Number(value)};
            }
            if (field === "categories") {
              throw new Error(t("common:csvImport.unsupportedMatchField", {field}));
            }
            return {column: field, value};
          });
          existing = await findCsvImportMatches(db, Tables.dishes, conditions);
          if (existing.length > 1 && name) {
            const [named] = await db.query(
              `SELECT id FROM ${Tables.dishes}
               WHERE number = $number
                 AND string::lowercase(name) = string::lowercase($name)
                 AND deleted_at = none
               LIMIT 2`,
              {number, name},
            );
            existing = (named ?? []).map((row: any) => ({id: row.id}));
          }
          if (existing.length > 1) {
            throw new Error(
              t("common:csvImport.ambiguousDishNumber", {
                number,
                defaultValue:
                  `Multiple dishes share number "${number}". Pass id (menu_item:…) or a unique name to update the correct dish.`,
              }),
            );
          }
        }
      }

      const codesToCheck = [
        ...(barcodeRaw ? [barcodeRaw] : []),
        ...extraBarcodes,
      ];
      if (codesToCheck.length > 0) {
        const collisions = await queryBarcodeCollisions(
          db,
          codesToCheck,
          existing.map((row: any) => row?.id),
        );
        if (collisions.length > 0) {
          const hit = collisions[0];
          throw new Error(
            t("toast:admin.barcodeInUse", {
              code: hit.code,
              name: hit.dishName,
            }),
          );
        }
      }

      await writeCsvImportRow(db as any, {
        mode: ctx.mode,
        table: Tables.dishes,
        existing,
        payload: dishData,
        notFoundMessage: t("common:csvImport.recordNotFound"),
        multipleMatchesMessage: t("common:csvImport.multipleMatches"),
      });
    },
  };
}
