import { beforeEach, describe, expect, it } from "vitest";
import {
  posStore,
  resetPosStoreDatabaseForTests,
} from "@/infrastructure/pos-store/index.ts";
import { getPosStoreDatabase } from "@/infrastructure/pos-store/db.ts";

describe("loyalty settle and refund", () => {
  beforeEach(async () => {
    resetPosStoreDatabaseForTests();
    await posStore.initialize();
    await posStore.upsertCatalogRecords("payment_type", [
      { id: "payment_type:cash", name: "Cash", type: "Cash" },
      { id: "payment_type:points", name: "Points", type: "Points", points_per_currency_unit: 100 },
    ]);
    await posStore.upsertCatalogRecords("loyalty_program", [
      { id: "loyalty_program:default", name: "Loyalty", earn_points_per_currency: 1, min_redeem_points: 0, is_active: true },
    ]);
    const db = getPosStoreDatabase();
    await db.customers.put({ id: "customer:ada", name: "Ada", points: 500 });
  });

  const openCheck = async () => {
    const created = await posStore.createOrderWithItems({
      invoiceNumber: 11,
      items: [{ dishId: "menu_item:d1", price: 10, quantity: 1 }],
    });
    await posStore.mergeOrder(created.order.id, { customer: "customer:ada" });
    return created;
  };

  it("rejects a points redeem when the check has no customer", async () => {
    const { order } = await posStore.createOrderWithItems({
      invoiceNumber: 12,
      items: [{ dishId: "menu_item:d1", price: 10, quantity: 1 }],
    });
    await expect(
      posStore.settleOrder({
        orderId: order.id,
        payments: [{ id: "p1", paymentTypeId: "payment_type:points", amount: 10, payable: 10, pointsSpent: 1000 }],
      }),
    ).rejects.toMatchObject({ code: "LOYALTY_CUSTOMER" });
  });

  it("redeems points, earns on the cash portion, and reverses both on a full refund", async () => {
    const { order, items } = await openCheck();
    await posStore.settleOrder({
      orderId: order.id,
      payments: [
        { id: "cash", paymentTypeId: "payment_type:cash", amount: 8, payable: 10 },
        { id: "pts", paymentTypeId: "payment_type:points", amount: 2, payable: 10, pointsSpent: 200 },
      ],
    });

    const db = getPosStoreDatabase();
    expect((await db.customers.get("customer:ada"))?.points).toBe(308);

    const ops = (await posStore.getPendingOutbox()).map((row) => row.operation!);
    const ledger = ops.filter((op) => op.payload?.table === "loyalty_transaction").map((op) => op.payload.data);
    expect(ledger.some((row) => row.type === "redeem" && row.points === -200)).toBe(true);
    expect(ledger.some((row) => row.type === "earn" && row.points === 8)).toBe(true);

    await posStore.refundOrder({
      orderId: order.id,
      itemIds: [items[0].id],
      userId: "user:u1",
    });
    expect((await db.customers.get("customer:ada"))?.points).toBe(500);
  });
});
