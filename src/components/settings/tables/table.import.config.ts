import {Tables} from "@/api/db/tables.ts";
import type {
  ImportConfiguration,
  ImportDbLike,
  ImportField,
  ImportRecord,
  ResolvedReference,
} from "@/lib/data-import/types.ts";
import {parseImportBool, requireRefId, type TFunc} from "@/lib/data-import/helpers.ts";
import {
  optionalIdField,
  resolveUpdateMatchesByIdOrLegacy,
} from "@/lib/data-import/match-by-id.ts";
import {toRecordId} from "@/lib/utils.ts";
import {
  assertCsvMatchValues,
  buildMatchConditions,
  findCsvImportMatches,
  writeCsvImportRow,
} from "@/utils/csv-import.ts";
import {normalizeTableNameAndNumber} from "@/components/settings/tables/table-name-number.ts";
import {normalizeTableShape} from "@/components/settings/floors/layout/table-shape.ts";

const LAYOUT_MIN = 50;
const LAYOUT_MAX = 500;

function parseOptionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function clampLayoutSize(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  return Math.min(LAYOUT_MAX, Math.max(LAYOUT_MIN, Math.round(value)));
}

function clampLayoutCoord(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  return Math.max(0, Math.round(value));
}

export function createTableImportConfig({
  db,
  t,
  defaultFloorName,
}: {
  db: ImportDbLike;
  t: TFunc;
  /** When set (e.g. layout editor), missing floor cells resolve to this floor name. */
  defaultFloorName?: string;
}): ImportConfiguration {
  const fields: ImportField[] = [
    optionalIdField(t),
    {
      name: "name",
      label: t("admin:columns.name"),
      type: "string",
      required: true,
      aliases: ["Name"],
      description:
        'Display prefix only (e.g. "F"). UI shows name+number as "F1". Do not put "F1" here when number is "1".',
      transform: (value, row) => {
        const fixed = normalizeTableNameAndNumber(value, row.number);
        row.number = fixed.number;
        return fixed.name;
      },
    },
    {
      name: "number",
      label: t("admin:columns.number"),
      type: "string",
      required: true,
      aliases: ["Number", "No"],
      description:
        'Numeric part only (e.g. "1".."10"). UI shows name+number. Do not repeat the prefix (not "F1").',
      transform: (value, row) => {
        const fixed = normalizeTableNameAndNumber(row.name, value);
        row.name = fixed.name;
        return fixed.number;
      },
    },
    {name: "ask_for_covers", label: t("admin:columns.askForCovers"), type: "boolean", defaultValue: false},
    {
      name: "allow_multiple_orders",
      label: t("admin:columns.allowMultipleOrders", {defaultValue: "Allow multiple orders"}),
      type: "boolean",
      optional: true,
      aliases: ["Allow multiple orders", "Multiple orders"],
    },
    {
      name: "capacity",
      label: t("admin:columns.capacity", {defaultValue: "Capacity"}),
      type: "number",
      optional: true,
      aliases: ["Capacity", "Seats", "Covers"],
    },
    {name: "background", label: t("admin:forms.backgroundColor"), type: "string", optional: true},
    {name: "color", label: t("admin:forms.fontColor"), type: "string", optional: true},
    {
      name: "floor",
      label: t("admin:columns.floor"),
      type: "reference",
      required: !defaultFloorName,
      optional: Boolean(defaultFloorName),
      defaultValue: defaultFloorName ? {label: defaultFloorName} : undefined,
      lookup: {table: Tables.floors, searchFields: ["name"], strategy: "case_insensitive"},
      aliases: ["Floor"],
    },
    {name: "priority", label: t("admin:columns.priority"), type: "number", defaultValue: 0},
    {
      name: "x",
      label: t("admin:forms.layoutX", {defaultValue: "Layout X"}),
      type: "number",
      optional: true,
      aliases: ["X", "Left", "Position X"],
      description: "Absolute canvas X in pixels (0+).",
    },
    {
      name: "y",
      label: t("admin:forms.layoutY", {defaultValue: "Layout Y"}),
      type: "number",
      optional: true,
      aliases: ["Y", "Top", "Position Y"],
      description: "Absolute canvas Y in pixels (0+).",
    },
    {
      name: "width",
      label: t("admin:forms.width", {defaultValue: "Width"}),
      type: "number",
      optional: true,
      aliases: ["Width", "W"],
      description: "Table width in pixels (50–500).",
    },
    {
      name: "height",
      label: t("admin:forms.height", {defaultValue: "Height"}),
      type: "number",
      optional: true,
      aliases: ["Height", "H"],
      description: "Table height in pixels (50–500).",
    },
    {
      name: "rounded",
      label: t("admin:forms.roundness", {defaultValue: "Shape"}),
      type: "string",
      optional: true,
      aliases: ["Shape", "Roundness", "Rounded"],
      description:
        "Shape token: square, rounded, circle, pill, oval, diamond, hexagon "
        + "(legacy rounded-none / rounded-xl / rounded-full also accepted).",
    },
    {
      name: "categories",
      label: t("admin:columns.categories"),
      type: "reference[]",
      optional: true,
      lookup: {table: Tables.categories, searchFields: ["name"], strategy: "case_insensitive"},
    },
    {
      name: "order_types",
      label: t("admin:columns.orderTypes"),
      type: "reference[]",
      optional: true,
      lookup: {table: Tables.order_types, searchFields: ["name"], strategy: "case_insensitive"},
    },
    {
      name: "payment_types",
      label: t("admin:columns.paymentTypes"),
      type: "reference[]",
      optional: true,
      lookup: {table: Tables.payment_types, searchFields: ["name"], strategy: "case_insensitive"},
    },
  ];

  return {
    id: "tables",
    entityLabel: t("admin:buttons.table", {defaultValue: "Table"}),
    shape: "records",
    fields,
    matchFields: ["number"],
    defaultMode: "create",
    db,
    extractionInstructions:
      "Extract restaurant table records including floor layout when present. "
      + "name is the prefix (e.g. F), number is digits (e.g. 1); UI displays name+number (F1). "
      + "Never put the full label in both fields. "
      + "Layout uses absolute canvas pixels: x/y (0+), width/height (50–500). "
      + "Shape (rounded) must be one of: square, rounded, circle, pill, oval, diamond, hexagon "
      + "(or legacy rounded-none, rounded-xl, rounded-full). "
      + "Map floor names, categories, order types, and payment types. "
      + "Optional capacity and allow_multiple_orders. Do not invent positions if absent.",
    onImportRow: async (record: ImportRecord, ctx) => {
      const v = record.values;
      const fixed = normalizeTableNameAndNumber(v.name, v.number);
      const name = fixed.name;
      const number = fixed.number;
      v.name = name;
      v.number = number;
      if (!name || !number) throw new Error(t("validation:required"));

      const floorId = requireRefId(v.floor as ResolvedReference, "Floor not found");
      const categoryIds = ((v.categories as ResolvedReference[]) || [])
        .filter((r) => r.id)
        .map((r) => toRecordId(r.id));
      const orderTypeIds = ((v.order_types as ResolvedReference[]) || [])
        .filter((r) => r.id)
        .map((r) => toRecordId(r.id));
      const paymentTypeIds = ((v.payment_types as ResolvedReference[]) || [])
        .filter((r) => r.id)
        .map((r) => toRecordId(r.id));

      const payload: any = {
        name,
        number,
        ask_for_covers: parseImportBool(v.ask_for_covers),
        background: v.background ? String(v.background) : undefined,
        color: v.color ? String(v.color) : undefined,
        priority: Number(v.priority ?? 0) || 0,
        floor: floorId,
        categories: categoryIds,
        order_types: orderTypeIds,
        payment_types: paymentTypeIds,
      };

      if (v.allow_multiple_orders !== undefined && v.allow_multiple_orders !== null && v.allow_multiple_orders !== "") {
        payload.allow_multiple_orders = parseImportBool(v.allow_multiple_orders);
      }
      const capacity = parseOptionalNumber(v.capacity);
      if (capacity !== undefined) payload.capacity = Math.max(0, Math.round(capacity));

      const x = clampLayoutCoord(parseOptionalNumber(v.x));
      const y = clampLayoutCoord(parseOptionalNumber(v.y));
      const width = clampLayoutSize(parseOptionalNumber(v.width));
      const height = clampLayoutSize(parseOptionalNumber(v.height));
      if (x !== undefined) payload.x = x;
      if (y !== undefined) payload.y = y;
      if (width !== undefined) payload.width = width;
      if (height !== undefined) payload.height = height;

      const roundedRaw = String(v.rounded ?? "").trim();
      if (roundedRaw) payload.rounded = normalizeTableShape(roundedRaw);

      const rowData: Record<string, string> = {
        name,
        number,
        ask_for_covers: String(payload.ask_for_covers),
        priority: String(payload.priority),
      };

      const idRaw = String(v.id ?? "").trim();
      if (!idRaw) {
        assertCsvMatchValues(rowData, ctx.matchFields, (field) =>
          t("common:csvImport.emptyMatchValue", {field})
        );
      }

      const relationMatchFields = ["categories", "order_types", "payment_types", "floor"];
      const existing = await resolveUpdateMatchesByIdOrLegacy(db, Tables.tables, {
        mode: ctx.mode,
        id: idRaw,
        softDelete: true,
        legacy: async () => {
          const conditions = buildMatchConditions(rowData, ctx.matchFields, (field, value) => {
            if (relationMatchFields.includes(field)) {
              throw new Error(t("common:csvImport.unsupportedMatchField", {field}));
            }
            if (field === "priority") return {column: "priority", value: Number(value)};
            if (field === "ask_for_covers") return {column: "ask_for_covers", value: parseImportBool(value)};
            return {column: field, value};
          });
          return findCsvImportMatches(db, Tables.tables, conditions);
        },
      });

      await writeCsvImportRow(db as any, {
        mode: ctx.mode,
        table: Tables.tables,
        existing,
        payload,
        notFoundMessage: t("common:csvImport.recordNotFound"),
        multipleMatchesMessage: t("common:csvImport.multipleMatches"),
      });
    },
  };
}
