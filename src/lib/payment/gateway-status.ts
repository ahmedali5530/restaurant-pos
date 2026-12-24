export const PAYMENT_GATEWAY_STATUS_KEY = "payment_gateway_status";

export type PaymentGatewayStatusRow = {
  enabled?: boolean;
  configured?: boolean;
  mode?: string;
};

export type PaymentGatewayStatusMap = Record<string, PaymentGatewayStatusRow>;

export function readPaymentGatewayStatus(
  settings: Array<{ key?: string; values?: unknown }> | null | undefined,
): PaymentGatewayStatusMap | null {
  const row = (settings ?? []).find((item) => item?.key === PAYMENT_GATEWAY_STATUS_KEY);
  if (!row?.values || typeof row.values !== "object" || Array.isArray(row.values)) {
    return null;
  }
  return row.values as PaymentGatewayStatusMap;
}

export function isRemotePaymentTypeAvailable(
  paymentType: { type?: unknown; gateway?: unknown } | null | undefined,
  status: PaymentGatewayStatusMap | null,
): boolean {
  if (String(paymentType?.type || "").toLowerCase() !== "remote") {
    return true;
  }
  const gateway = String(paymentType?.gateway || "").trim().toLowerCase();
  if (!gateway) return false;
  // Before the Integrations backfill, keep showing Remote tenders that already have a gateway.
  if (!status) return true;
  const row = status[gateway];
  return Boolean(row?.enabled && row?.configured);
}
