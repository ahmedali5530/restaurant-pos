import {describe, expect, it, vi} from "vitest";
import {createAiPurchaseImportConfig} from "@/lib/ai/import-configs/inventory-documents.ts";
import type {ImportDbLike, ImportRecord} from "@/lib/data-import/types.ts";
import {toRecordId} from "@/lib/utils.ts";

const t = (key: string, options?: any) => options?.defaultValue ?? key;

const purchaseRecord = (): ImportRecord => ({
  rowIndex: 0,
  values: {
    item: "Salt",
    quantity: 1,
    price: 10,
    supplier: "Self",
    location: "Main store",
    post: false,
    comments: "Live reorder",
  },
  issues: [],
});

const makeDb = () => {
  const creates: Array<{table: string; payload: any}> = [];
  const db: ImportDbLike & {creates: typeof creates} = {
    creates,
    query: vi.fn(async (sql: string) => {
      if (sql.includes("inventory_item")) {
        return [[{id: "inventory_item:salt", name: "Salt", code: "SALT", price: 10}]];
      }
      if (sql.includes("inventory_supplier")) {
        return [[{id: "inventory_supplier:self"}]];
      }
      if (sql.includes("inventory_location")) {
        return [[{id: "inventory_location:main"}]];
      }
      if (sql.includes("invoice_number") || sql.includes("max_value")) {
        return [[{max_value: 12}]];
      }
      return [[]];
    }),
    create: vi.fn(async (table: string, payload: any) => {
      creates.push({table, payload});
      return [{id: `${table}:new`, ...payload}];
    }),
    merge: vi.fn(async () => [{}]),
  };
  return db;
};

describe("createAiPurchaseImportConfig", () => {
  it("saves created_by from the confirming user", async () => {
    const db = makeDb();
    const config = createAiPurchaseImportConfig({
      db,
      t,
      context: {userId: "user:manager"},
    });

    await config.onImportRow(purchaseRecord(), {mode: "create", matchFields: [], index: 0});

    const purchase = db.creates.find((row) => row.table === "inventory_purchase");
    expect(purchase?.payload.created_by).toEqual(toRecordId("user:manager"));
  });

  it("refuses to create a purchase without a signed-in user", async () => {
    const db = makeDb();
    const config = createAiPurchaseImportConfig({db, t, context: {}});

    await expect(
      config.onImportRow(purchaseRecord(), {mode: "create", matchFields: [], index: 0}),
    ).rejects.toThrow("Sign in to confirm this change");
    expect(db.creates).toHaveLength(0);
  });
});
