import {Tables} from "@/api/db/tables.ts";
import type {
  ImportConfiguration,
  ImportDbLike,
  ImportField,
  ImportRecord,
  ResolvedReference,
} from "@/lib/data-import/types.ts";
import {parseImportBool, type TFunc} from "@/lib/data-import/helpers.ts";
import {toRecordId} from "@/lib/utils.ts";
import {
  optionalIdField,
  resolveUpdateMatchesByIdOrLegacy,
} from "@/lib/data-import/match-by-id.ts";
import {
  assertCsvMatchValues,
  buildMatchConditions,
  findCsvImportMatches,
  writeCsvImportRow,
} from "@/utils/csv-import.ts";
import {nextCardNumber} from "@/lib/loyalty/points.ts";
import {posStore} from "@/infrastructure/pos-store/pos-store.ts";
import {terminalSyncService} from "@/infrastructure/sync/sync-service.ts";

const groupRefs = (refs: ResolvedReference[] | undefined) =>
  (refs ?? []).filter((ref) => ref.id);

async function allocateCardNumber(db: ImportDbLike, preferred?: string) {
  const wanted = String(preferred ?? "").trim();
  if (wanted) return wanted;
  const [existing] = await db.query(`SELECT card_number FROM ${Tables.customers} WHERE card_number != NONE`);
  const [programs] = await db.query(`SELECT card_prefix FROM ${Tables.loyalty_programs} LIMIT 1`);
  const prefix = Array.isArray(programs) && programs[0]?.card_prefix ? String(programs[0].card_prefix) : "LC";
  return nextCardNumber(prefix, (Array.isArray(existing) ? existing : []).map((row: any) => String(row.card_number || "")));
}

async function mirrorCustomer(id: unknown, payload: Record<string, unknown>) {
  await posStore.updateCustomer({
    id,
    ...payload,
    groups: Array.isArray(payload.groups) ? payload.groups.map((group) => String(group)) : [],
  });
  void terminalSyncService.synchronize().catch(() => undefined);
}

export function createCustomerImportConfig({
  db,
  t,
}: {
  db: ImportDbLike;
  t: TFunc;
}): ImportConfiguration {
  const fields: ImportField[] = [
    optionalIdField(t),
    {
      name: "name",
      label: t("loyalty:columns.name"),
      type: "string",
      required: true,
      aliases: ["Name", "Customer"],
    },
    {
      name: "phone",
      label: t("loyalty:columns.phone"),
      type: "string",
      optional: true,
      aliases: ["Phone", "Mobile", "Number"],
    },
    {
      name: "email",
      label: t("loyalty:columns.email"),
      type: "string",
      optional: true,
      aliases: ["Email"],
    },
    {
      name: "address",
      label: t("loyalty:columns.address"),
      type: "string",
      optional: true,
      aliases: ["Address"],
    },
    {
      name: "card_number",
      label: t("loyalty:columns.card"),
      type: "string",
      optional: true,
      aliases: ["Card", "Card number", "Loyalty card"],
    },
    {
      name: "groups",
      label: t("loyalty:columns.groups"),
      type: "reference[]",
      optional: true,
      aliases: ["Groups", "Group"],
      lookup: {
        table: Tables.customer_groups,
        searchFields: ["name", "slug"],
        strategy: "case_insensitive",
        softDelete: false,
      },
    },
    {
      name: "marketing_opt_in",
      label: t("loyalty:forms.marketingOptIn"),
      type: "boolean",
      optional: true,
      defaultValue: false,
      aliases: ["Marketing", "Opt in", "Marketing opt in"],
    },
    {
      name: "points",
      label: t("loyalty:columns.points"),
      type: "number",
      optional: true,
      exportOnly: true,
      aliases: ["Points", "Balance"],
    },
  ];

  return {
    id: "customers",
    entityLabel: t("loyalty:buttons.customer", {defaultValue: "Customer"}),
    shape: "records",
    fields,
    matchFields: ["card_number", "phone"],
    defaultMode: "upsert",
    db,
    extractionInstructions:
      "Extract restaurant customers with name, optional phone, email, address, loyalty card number, pipe-separated group names, and marketing opt-in. Do not extract or invent points balances.",
    onImportRow: async (record: ImportRecord, ctx) => {
      const values = record.values;
      const name = String(values.name ?? "").trim();
      if (!name) throw new Error(t("validation:required"));

      const groups = groupRefs(values.groups as ResolvedReference[]);
      const phone = String(values.phone ?? "").trim();
      const email = String(values.email ?? "").trim();
      const address = String(values.address ?? "").trim();
      const cardRaw = String(values.card_number ?? "").trim();
      const idRaw = String(values.id ?? "").trim();

      const rowData: Record<string, string> = {
        card_number: cardRaw,
        phone,
        name,
      };
      const selectedMatchFields = (ctx.matchFields ?? []).filter((field) => field === "card_number" || field === "phone");
      const matchFields = selectedMatchFields.length ? selectedMatchFields : ["card_number", "phone"];
      const usableMatchFields = matchFields.filter((field) => String(rowData[field] ?? "").trim() !== "");
      if (!idRaw && ctx.mode === "update" && usableMatchFields.length === 0) {
        assertCsvMatchValues(rowData, matchFields, (field) =>
          t("common:csvImport.emptyMatchValue", {field})
        );
      }

      const existing = await resolveUpdateMatchesByIdOrLegacy(db, Tables.customers, {
        mode: ctx.mode,
        id: idRaw,
        softDelete: false,
        legacy: async () => {
          const tryFields = usableMatchFields.length ? usableMatchFields : [];
          for (const field of tryFields) {
            const conditions = buildMatchConditions({[field]: rowData[field]}, [field], (column, value) => {
              if (column === "groups" || column === "marketing_opt_in") {
                throw new Error(t("common:csvImport.unsupportedMatchField", {field: column}));
              }
              return {column, value};
            });
            const matches = await findCsvImportMatches(db, Tables.customers, conditions, {softDelete: false});
            if (matches.length) return matches;
          }
          return [];
        },
      });

      const creating = ctx.mode === "create" || existing.length === 0;
      const card_number = creating
        ? await allocateCardNumber(db, cardRaw)
        : (cardRaw || undefined);

      const payload: Record<string, unknown> = {
        name,
        phone,
        email,
        address,
        marketing_opt_in: parseImportBool(values.marketing_opt_in),
        groups: groups.map((ref) => toRecordId(ref.id)),
        tags: groups.map((ref) => String(ref.label || "").trim()).filter(Boolean),
      };
      if (card_number) payload.card_number = card_number;

      const [groupRows] = groups.length
        ? await db.query(
          `SELECT id, slug FROM ${Tables.customer_groups} WHERE id IN $ids`,
          {ids: groups.map((ref) => toRecordId(ref.id))},
        )
        : [[]];
      const slugs = (Array.isArray(groupRows) ? groupRows : [])
        .map((row: any) => String(row.slug || "").trim())
        .filter(Boolean);
      if (slugs.length) payload.tags = slugs;

      const result = await writeCsvImportRow(db as any, {
        mode: ctx.mode,
        table: Tables.customers,
        existing,
        payload,
        useCreate: true,
        notFoundMessage: t("common:csvImport.recordNotFound"),
        multipleMatchesMessage: t("common:csvImport.multipleMatches"),
      });

      let savedId = existing[0]?.id;
      if (result === "created") {
        const lookupCard = String(payload.card_number || "");
        const [created] = lookupCard
          ? await db.query(`SELECT id FROM ${Tables.customers} WHERE card_number = $card LIMIT 1`, {card: lookupCard})
          : await db.query(
            `SELECT id FROM ${Tables.customers} WHERE name = $name AND phone = $phone ORDER BY created_at DESC LIMIT 1`,
            {name, phone},
          );
        savedId = Array.isArray(created) ? created[0]?.id : created?.id;
      }
      if (savedId) {
        await mirrorCustomer(savedId, payload);
      }
    },
  };
}
