import type {getSaleVsConsumptionReport} from "@/api/reports/inventory/consumption.ts";

export type SaleVsConsumptionReportData = Awaited<
  ReturnType<typeof getSaleVsConsumptionReport>
>;

export type SaleVsConsumptionTab = "management" | "storekeeper" | "costing";
