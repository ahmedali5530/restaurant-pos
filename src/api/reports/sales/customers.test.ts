import {describe, expect, it} from "vitest";
import {aggregateCustomerAnalytics} from "@/api/reports/sales/customers.ts";
import type {Order} from "@/api/model/order.ts";

const paidOrder = (partial: Record<string, unknown>): Order => partial as unknown as Order;

describe("aggregateCustomerAnalytics", () => {
  it("ranks linked customers and keeps walk-in checks unattached", () => {
    const result = aggregateCustomerAnalytics([
      paidOrder({
        id: "order:1",
        created_at: "2026-12-01T12:00:00.000Z",
        customer: {id: "customer:ada", name: "Ada", phone: "111", card_number: "C1"},
        order_type: {name: "Dine-in"},
        items: [{item: {name: "Burger"}, quantity: 2, price: 10}],
      }),
      paidOrder({
        id: "order:2",
        created_at: "2026-12-11T12:00:00.000Z",
        customer: {id: "customer:ada", name: "Ada", phone: "111", card_number: "C1"},
        order_type: {name: "Takeaway"},
        items: [{item: {name: "Fries"}, quantity: 1, price: 4}],
      }),
      paidOrder({
        id: "order:3",
        created_at: "2026-12-05T12:00:00.000Z",
        customer: {id: "customer:bea", name: "Bea", phone: "222"},
        order_type: {name: "Dine-in"},
        items: [{item: {name: "Burger"}, quantity: 1, price: 10}],
      }),
      paidOrder({
        id: "order:4",
        created_at: "2026-12-06T12:00:00.000Z",
        order_type: {name: "Dine-in"},
        items: [{item: {name: "Soup"}, quantity: 1, price: 8}],
      }),
    ], {
      startDate: "2026-12-01T00:00:00.000Z",
      endDate: "2026-12-31T00:00:00.000Z",
    });

    expect(result.customers.map((row) => row.name)).toEqual(["Ada", "Bea"]);
    expect(result.unattached.orderCount).toBe(1);
    expect(result.unattached.netSales).toBe(8);

    const ada = result.customers[0];
    expect(ada.orderCount).toBe(2);
    expect(ada.netSales).toBe(24);
    expect(ada.averageTicket).toBe(12);
    expect(ada.averageDaysBetweenOrders).toBe(10);
    expect(ada.ordersPer30Days).toBe(2);
    expect(ada.topOrderType).toBe("Dine-in");
    expect(ada.topDish).toBe("Burger");
    expect(ada.orderTypes).toHaveLength(2);
    expect(ada.recentOrders[0]?.id).toBe("order:2");
  });

  it("uses report date-time strings for orders per 30 days", () => {
    const result = aggregateCustomerAnalytics([
      paidOrder({
        id: "order:1",
        created_at: "2026-12-18T11:00:00.000Z",
        customer: {id: "customer:ada", name: "Ada", phone: "111"},
        order_type: {name: "Delivery"},
        items: [{item: {name: "Burger"}, quantity: 1, price: 10}],
      }),
      paidOrder({
        id: "order:2",
        created_at: "2026-12-18T12:00:00.000Z",
        customer: {id: "customer:ada", name: "Ada", phone: "111"},
        order_type: {name: "Delivery"},
        items: [{item: {name: "Burger"}, quantity: 1, price: 10}],
      }),
    ], {
      startDate: "2026-12-01 00:00",
      endDate: "2026-12-31 23:59",
    });

    expect(result.customers[0]?.ordersPer30Days).toBeLessThan(10);
  });

  it("filters the ranking by name, phone, or card", () => {
    const orders = [
      paidOrder({
        id: "order:1",
        created_at: "2026-12-01T12:00:00.000Z",
        customer: {id: "customer:ada", name: "Ada", phone: "111", card_number: "LC001"},
        order_type: {name: "Dine-in"},
        items: [{item: {name: "Burger"}, quantity: 1, price: 10}],
      }),
      paidOrder({
        id: "order:2",
        created_at: "2026-12-02T12:00:00.000Z",
        customer: {id: "customer:bea", name: "Bea", phone: "222"},
        order_type: {name: "Dine-in"},
        items: [{item: {name: "Tea"}, quantity: 1, price: 3}],
      }),
    ];

    expect(aggregateCustomerAnalytics(orders, {query: "lc001"}).customers.map((row) => row.name)).toEqual(["Ada"]);
    expect(aggregateCustomerAnalytics(orders, {query: "222"}).customers.map((row) => row.name)).toEqual(["Bea"]);
  });
});
