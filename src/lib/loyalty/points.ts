import { DEFAULT_POINTS_PER_CURRENCY_UNIT } from "@/api/model/loyalty.ts";

export const roundMoney = (value: number) => Math.round((Number(value) || 0) * 100) / 100;

export const asPoints = (value: unknown) => {
  const n = Math.floor(Number(value) || 0);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
};

export const pointsRate = (paymentType?: { points_per_currency_unit?: number | null } | null) => {
  const rate = Number(paymentType?.points_per_currency_unit);
  return rate > 0 ? rate : DEFAULT_POINTS_PER_CURRENCY_UNIT;
};

/** Currency value of a points quantity at the tender conversion rate. */
export const currencyFromPoints = (points: number, rate: number) =>
  roundMoney(asPoints(points) / (rate > 0 ? rate : DEFAULT_POINTS_PER_CURRENCY_UNIT));

/** Points needed to cover a currency amount. */
export const pointsFromCurrency = (amount: number, rate: number) =>
  Math.max(0, Math.round(roundMoney(amount) * (rate > 0 ? rate : DEFAULT_POINTS_PER_CURRENCY_UNIT)));

export const earnPointsForAmount = (amount: number, earnRate: number) => {
  const paid = roundMoney(amount);
  const rate = Number(earnRate);
  if (!(paid > 0) || !(rate > 0)) return 0;
  return Math.floor(paid * rate);
};

/** Earn only on currency paid with non-points tenders. */
export const loyaltySettleTotals = (
  payments: Array<{ amount: number; isPoints?: boolean; pointsSpent?: number | null }>,
  earnRate: number,
) => {
  let redeemed = 0;
  let earnBase = 0;
  for (const payment of payments) {
    if (payment.isPoints) {
      redeemed += asPoints(payment.pointsSpent);
    } else {
      earnBase += Number(payment.amount) || 0;
    }
  }
  return {
    redeemed,
    earnBase: roundMoney(earnBase),
    earned: earnPointsForAmount(earnBase, earnRate),
  };
};

export const refundLoyaltyDelta = (input: {
  earned: number;
  redeemed: number;
  refundRatio: number;
  fullRefund: boolean;
}) => {
  const ratio = Math.max(0, Math.min(1, Number(input.refundRatio) || 0));
  const reverseEarn = input.fullRefund ? asPoints(input.earned) : Math.floor(asPoints(input.earned) * ratio);
  return {
    reverseEarn,
    restoreRedeem: input.fullRefund ? asPoints(input.redeemed) : 0,
  };
};

export const maxRedeemCurrency = (balance: number, rate: number, remaining: number) =>
  roundMoney(Math.min(Math.max(0, remaining), currencyFromPoints(balance, rate)));

export const slugifyGroup = (name: string) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

export const nextCardNumber = (prefix: string, existing: Iterable<string>) => {
  const used = new Set([...existing].map((value) => String(value).toUpperCase()));
  const head = String(prefix || "LC").replace(/[^A-Za-z0-9]/g, "").toUpperCase() || "LC";
  for (let i = 0; i < 40; i += 1) {
    const body = String(Math.floor(100000 + Math.random() * 900000));
    const card = `${head}${body}`;
    if (!used.has(card)) return card;
  }
  return `${head}${Date.now().toString().slice(-8)}`;
};

export const cardLookupValue = (raw: string) => {
  const value = String(raw || "").trim();
  if (!value) return "";
  return value.replace(/^LOYALTY:/i, "").trim();
};

export const campaignEligible = (
  customer: {
    marketing_opt_in?: boolean | null;
    phone?: string | number | null;
    email?: string | null;
    groups?: unknown;
  },
  channel: "sms" | "email" | "whatsapp",
  groupId?: string | null,
) => {
  if (!customer?.marketing_opt_in) return false;
  if (groupId) {
    const groups = Array.isArray(customer.groups) ? customer.groups : [];
    const ids = groups.map((row) => String((row as any)?.id ?? row));
    if (!ids.includes(String(groupId))) return false;
  }
  if (channel === "email") return Boolean(String(customer.email || "").trim());
  return Boolean(String(customer.phone || "").trim());
};

export const renderCampaignBody = (
  template: string,
  customer: { name?: string; points?: number | null },
) =>
  String(template || "")
    .replaceAll("{{name}}", String(customer.name || ""))
    .replaceAll("{{points}}", String(asPoints(customer.points)));
