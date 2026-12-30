import { DEFAULT_LOYALTY_PROGRAM, type LoyaltyProgram } from "@/api/model/loyalty.ts";
import { getCatalogTable } from "@/infrastructure/pos-store/catalog.ts";
import { getPosStoreDatabase } from "@/infrastructure/pos-store/db.ts";
import { recordId } from "@/infrastructure/pos-store/identity.ts";
import type { CustomerRecord, OrderPaymentRecord } from "@/infrastructure/pos-store/types.ts";
import {
  asPoints,
  earnPointsForAmount,
  pointsFromCurrency,
  pointsRate,
} from "@/lib/loyalty/points.ts";
import { isPointsPaymentType } from "@/lib/order.ts";
import { PosStoreError } from "@/infrastructure/pos-store/types.ts";

export async function loadLoyaltyProgram(): Promise<LoyaltyProgram> {
  const rows = await getCatalogTable<LoyaltyProgram>("loyalty_program");
  const row = rows.find((item) => item.is_active !== false) ?? rows[0];
  return { ...DEFAULT_LOYALTY_PROGRAM, ...(row ?? {}) };
}

export async function loadPaymentTypeMap() {
  const rows = await getCatalogTable<any>("payment_type");
  return new Map(rows.map((row) => [String(row.id), row]));
}

type LedgerWrite = {
  customer: CustomerRecord;
  type: "earn" | "redeem" | "adjust" | "reverse";
  points: number;
  orderId?: string | null;
  paymentId?: string | null;
  amount?: number | null;
  description?: string | null;
  createdBy?: string | null;
  createdAt: string;
};

export async function writeLoyaltyChange(
  input: LedgerWrite,
  enqueue: (op: {
    aggregateType: string;
    aggregateId: string;
    operationType: "CREATE_RECORD" | "MERGE_RECORD";
    payload: any;
    createdAt: string;
  }) => Promise<unknown>,
) {
  const db = getPosStoreDatabase();
  const customerId = recordId("customer", input.customer.id);
  const nextBalance = asPoints(input.customer.points) + input.points;
  if (nextBalance < 0) {
    throw new PosStoreError("LOYALTY_POINTS", "Not enough loyalty points");
  }
  const customer: CustomerRecord = {
    ...input.customer,
    id: customerId,
    points: nextBalance,
  };
  await db.customers.put(customer);
  await enqueue({
    aggregateType: "customer",
    aggregateId: customerId,
    operationType: "MERGE_RECORD",
    payload: { table: "customer", recordId: customerId, data: { points: nextBalance } },
    createdAt: input.createdAt,
  });

  const txnId = recordId("loyalty_transaction");
  const txn = {
    id: txnId,
    customer: customerId,
    type: input.type,
    points: input.points,
    balance_after: nextBalance,
    order: input.orderId ?? null,
    payment: input.paymentId ?? null,
    amount: input.amount ?? null,
    description: input.description ?? null,
    created_at: input.createdAt,
    created_by: input.createdBy ?? null,
  };
  await enqueue({
    aggregateType: "loyalty_transaction",
    aggregateId: txnId,
    operationType: "CREATE_RECORD",
    payload: { table: "loyalty_transaction", recordId: txnId, data: txn },
    createdAt: input.createdAt,
  });
  return { customer, txn };
}

export function pointsSpentForPayment(
  payment: { amount: number; pointsSpent?: number | null; paymentTypeId: string },
  paymentType: any,
) {
  if (!isPointsPaymentType(paymentType)) return 0;
  if (payment.pointsSpent != null && Number(payment.pointsSpent) > 0) {
    return asPoints(payment.pointsSpent);
  }
  return pointsFromCurrency(payment.amount, pointsRate(paymentType));
}

export async function applyLoyaltyOnSettle(input: {
  orderId: string;
  customerId?: string | null;
  payments: Array<{
    id: string;
    amount: number;
    paymentTypeId: string;
    pointsSpent?: number | null;
  }>;
  cashierId?: string | null;
  createdAt: string;
  enqueue: LedgerWrite extends never ? never : Parameters<typeof writeLoyaltyChange>[1];
}) {
  const program = await loadLoyaltyProgram();
  if (program.is_active === false) return { earned: 0, redeemed: 0 };

  const types = await loadPaymentTypeMap();
  const db = getPosStoreDatabase();
  let redeemed = 0;
  let earnBase = 0;
  const redeemLines: Array<{ paymentId: string; points: number; amount: number }> = [];

  for (const payment of input.payments) {
    const paymentType = types.get(String(payment.paymentTypeId));
    if (isPointsPaymentType(paymentType)) {
      const spent = pointsSpentForPayment(payment, paymentType);
      redeemed += spent;
      redeemLines.push({ paymentId: payment.id, points: spent, amount: payment.amount });
    } else {
      earnBase += Number(payment.amount) || 0;
    }
  }

  if (redeemed <= 0 && earnBase <= 0) return { earned: 0, redeemed: 0 };
  if (!input.customerId) {
    if (redeemed > 0) throw new PosStoreError("LOYALTY_CUSTOMER", "Attach a customer before redeeming points");
    return { earned: 0, redeemed: 0 };
  }

  const customerId = recordId("customer", String(input.customerId));
  let customer = await db.customers.get(customerId);
  if (!customer) {
    customer = { id: customerId, name: "", points: 0 };
  }

  const minRedeem = Math.max(asPoints(program.min_redeem_points), 0);
  if (redeemed > 0 && redeemed < minRedeem) {
    throw new PosStoreError("LOYALTY_MIN", `Redeem at least ${minRedeem} points`);
  }
  if (redeemed > asPoints(customer.points)) {
    throw new PosStoreError("LOYALTY_POINTS", "Not enough loyalty points");
  }

  for (const line of redeemLines) {
    if (line.points <= 0) continue;
    const result = await writeLoyaltyChange(
      {
        customer,
        type: "redeem",
        points: -line.points,
        orderId: input.orderId,
        paymentId: line.paymentId,
        amount: line.amount,
        description: "Redeemed at checkout",
        createdBy: input.cashierId,
        createdAt: input.createdAt,
      },
      input.enqueue,
    );
    customer = result.customer;
  }

  const earned = earnPointsForAmount(earnBase, program.earn_points_per_currency);
  if (earned > 0) {
    const result = await writeLoyaltyChange(
      {
        customer,
        type: "earn",
        points: earned,
        orderId: input.orderId,
        amount: earnBase,
        description: "Earned on paid check",
        createdBy: input.cashierId,
        createdAt: input.createdAt,
      },
      input.enqueue,
    );
    customer = result.customer;
  }

  return { earned, redeemed, customer };
}

export async function reverseLoyaltyOnRefund(input: {
  orderId: string;
  customerId?: string | null;
  payments: OrderPaymentRecord[];
  refundRatio: number;
  fullRefund: boolean;
  cashierId?: string | null;
  createdAt: string;
  enqueue: Parameters<typeof writeLoyaltyChange>[1];
}) {
  if (!input.customerId) return;
  const types = await loadPaymentTypeMap();
  const db = getPosStoreDatabase();
  const customerId = recordId("customer", String(input.customerId));
  let customer = (await db.customers.get(customerId)) ?? { id: customerId, name: "", points: 0 };

  let earnBase = 0;
  let redeemed = 0;
  for (const payment of input.payments) {
    const paymentType = types.get(String(payment.payment_type));
    if (isPointsPaymentType(paymentType)) {
      redeemed += asPoints(payment.points_spent) || pointsFromCurrency(payment.amount, pointsRate(paymentType));
    } else {
      earnBase += Number(payment.amount) || 0;
    }
  }

  const program = await loadLoyaltyProgram();
  const earned = earnPointsForAmount(earnBase, program.earn_points_per_currency);
  const reverseEarn = input.fullRefund ? earned : Math.floor(earned * Math.max(0, Math.min(1, input.refundRatio)));
  if (reverseEarn > 0) {
    const take = Math.min(reverseEarn, asPoints(customer.points));
    if (take > 0) {
      const result = await writeLoyaltyChange(
        {
          customer,
          type: "reverse",
          points: -take,
          orderId: input.orderId,
          description: "Reversed earned points after refund",
          createdBy: input.cashierId,
          createdAt: input.createdAt,
        },
        input.enqueue,
      );
      customer = result.customer;
    }
  }

  if (input.fullRefund && redeemed > 0) {
    await writeLoyaltyChange(
      {
        customer,
        type: "reverse",
        points: redeemed,
        orderId: input.orderId,
        description: "Restored redeemed points after refund",
        createdBy: input.cashierId,
        createdAt: input.createdAt,
      },
      input.enqueue,
    );
  }
}
