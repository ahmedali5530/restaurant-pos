import {cn} from "@/lib/utils.ts";

export const varianceClass = (value: number) => {
  if (value > 0) return "text-warning-600";
  if (value < 0) return "text-info-600";
  return "text-foreground";
};

export const profitClass = (value: number | null | undefined) => {
  if (value == null) return "text-muted";
  return value >= 0 ? "text-success-600" : "text-danger-600";
};

export const rowHighlightClass = (opts: {
  usageQtyVariance: number;
  stockQtyVariance: number;
  actualClosingQty: number;
  hasMissingCost?: boolean;
}) => {
  if (opts.hasMissingCost) return "bg-warning-50";
  if (opts.actualClosingQty < 0) return "bg-danger-50";
  const usageAbs = Math.abs(opts.usageQtyVariance);
  const stockAbs = Math.abs(opts.stockQtyVariance);
  if (usageAbs >= 1 && stockAbs >= 1) return "bg-danger-50";
  if (usageAbs >= 1) return "bg-warning-50";
  if (stockAbs >= 1) return "bg-info-50";
  return "";
};

export const sectionCardClass =
  "overflow-hidden rounded-lg border border-border bg-surface-elevated";

export const kpiValueClass = cn(
  "text-lg font-semibold tabular-nums text-foreground",
);
