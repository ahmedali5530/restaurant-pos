import {
  CLOCK,
  CLOSING,
  INVENTORY,
  KITCHEN,
  MENU,
  ORDER_DISPLAY,
  ORDERS,
  QUICK,
  REPORTS,
  REPORTS_ACTIVITY,
  REPORTS_AI,
  REPORTS_AUDIT,
  REPORTS_BUFFET,
  REPORTS_CASH_CLOSING,
  REPORTS_CONSUMPTION,
  REPORTS_COUPON,
  REPORTS_CURRENT_INVENTORY,
  REPORTS_DELIVERY_DENSITY,
  REPORTS_DETAILED_INVENTORY,
  REPORTS_DISCOUNTS,
  REPORTS_EXPENSE,
  REPORTS_INVENTORY_DASHBOARD,
  REPORTS_ISSUE,
  REPORTS_ISSUE_RETURN,
  REPORTS_KITCHEN_RECONCILIATION,
  REPORTS_LABOR_ATTENDANCE,
  REPORTS_LABOR_DAILY_COST,
  REPORTS_LABOR_DASHBOARD,
  REPORTS_LABOR_OVERTIME,
  REPORTS_LABOR_PAYROLL_SUMMARY,
  REPORTS_LABOR_SCHEDULED_VS_ACTUAL,
  REPORTS_LABOR_SCHEDULE_ROSTER,
  REPORTS_MERGE_ORDERS,
  REPORTS_ORDER_FISCAL,
  REPORTS_ORDER_LIFECYCLE,
  REPORTS_ORDER_RECEIPT,
  REPORTS_PRODUCT_HOURLY,
  REPORTS_PRODUCT_LIST,
  REPORTS_PRODUCT_MIX_SUMMARY,
  REPORTS_PRODUCT_MIX_WEEKLY,
  REPORTS_PRODUCTION,
  REPORTS_PURCHASE,
  REPORTS_PURCHASE_ORDER,
  REPORTS_PURCHASE_RETURN,
  REPORTS_SALE_VS_CONSUMPTION,
  REPORTS_SALES_ADVANCED,
  REPORTS_SALES_DASHBOARD,
  REPORTS_SALES_HOURLY_LABOUR,
  REPORTS_SALES_HOURLY_LABOUR_WEEKLY,
  REPORTS_SALES_SERVER,
  REPORTS_SALES_SUMMARY,
  REPORTS_CUSTOMER_ANALYTICS,
  REPORTS_SALES_SUMMARY2,
  REPORTS_SALES_WEEKLY,
  REPORTS_SPLIT_ORDERS,
  REPORTS_TABLES_SUMMARY,
  REPORTS_TAX,
  REPORTS_TIPS,
  REPORTS_VOIDS,
  REPORTS_WASTE,
  SETTINGS,
  SUMMARY,
  TIP_DISTRIBUTION,
} from '@/routes/posr.ts';
import {
  findSectionByPath,
  isSectionPageEnabled,
  normalizePath,
} from '@/routes/section-pages.ts';

/** Path → permission module. `/clock` is omitted so it stays ungated. */
const LEAF_ROUTE_MODULES: Record<string, string> = {
  [MENU]: 'menu',
  [QUICK]: 'menu',
  [ORDERS]: 'orders',
  [SUMMARY]: 'summary',
  [KITCHEN]: 'kitchen',
  [ORDER_DISPLAY]: 'order_display',
  [CLOSING]: 'closing',
  [SETTINGS]: 'settings',
  [TIP_DISTRIBUTION]: 'tips',
  [REPORTS]: 'reports',
};

const REPORT_PATH_MODULES: Record<string, string> = {
  [REPORTS_AI]: 'reports.ai',
  [REPORTS_SALES_DASHBOARD]: 'reports.sales_dashboard',
  [REPORTS_INVENTORY_DASHBOARD]: 'reports.inventory_dashboard',
  [REPORTS_AUDIT]: 'reports.changefeed',
  [REPORTS_CASH_CLOSING]: 'reports.cash_closing',
  [REPORTS_DISCOUNTS]: 'reports.discount',
  [REPORTS_TAX]: 'reports.tax',
  [REPORTS_COUPON]: 'reports.coupon',
  [REPORTS_MERGE_ORDERS]: 'reports.merge_orders',
  [REPORTS_SPLIT_ORDERS]: 'reports.split_orders',
  [REPORTS_ORDER_LIFECYCLE]: 'reports.order_life_cycle',
  [REPORTS_ORDER_RECEIPT]: 'reports.order_receipt',
  [REPORTS_ORDER_FISCAL]: 'reports.order_fiscal',
  [REPORTS_EXPENSE]: 'reports.expense',
  [REPORTS_ACTIVITY]: 'reports.activity',
  [REPORTS_PRODUCT_HOURLY]: 'reports.products_hourly',
  [REPORTS_PRODUCT_LIST]: 'reports',
  [REPORTS_PRODUCT_MIX_SUMMARY]: 'reports.product_mix_summary',
  [REPORTS_PRODUCT_MIX_WEEKLY]: 'reports.product_mix_weekly',
  [REPORTS_SALES_ADVANCED]: 'reports.advanced_sales',
  [REPORTS_DELIVERY_DENSITY]: 'reports.delivery_density',
  [REPORTS_SALES_HOURLY_LABOUR]: 'reports.sales_hourly_labour',
  [REPORTS_SALES_HOURLY_LABOUR_WEEKLY]: 'reports.sales_hourly_labour_weekly',
  [REPORTS_SALES_SERVER]: 'reports.server_sales',
  [REPORTS_SALES_SUMMARY]: 'reports.sales_summary',
  [REPORTS_CUSTOMER_ANALYTICS]: 'reports.customer_analytics',
  [REPORTS_SALES_SUMMARY2]: 'reports.sales_summary_2',
  [REPORTS_SALES_WEEKLY]: 'reports.sales_weekly',
  [REPORTS_TIPS]: 'reports.tips',
  [REPORTS_TABLES_SUMMARY]: 'reports',
  [REPORTS_VOIDS]: 'reports.voids',
  [REPORTS_DETAILED_INVENTORY]: 'reports.detailed_inventory',
  [REPORTS_CURRENT_INVENTORY]: 'reports.current_inventory',
  [REPORTS_PURCHASE]: 'reports.purchase',
  [REPORTS_PURCHASE_ORDER]: 'reports.purchase_order',
  [REPORTS_PURCHASE_RETURN]: 'reports.purchase_return',
  [REPORTS_ISSUE]: 'reports.issue',
  [REPORTS_ISSUE_RETURN]: 'reports.issue_return',
  [REPORTS_WASTE]: 'reports.waste',
  [REPORTS_CONSUMPTION]: 'reports.consumption',
  [REPORTS_SALE_VS_CONSUMPTION]: 'reports.sale_vs_inventory',
  [REPORTS_KITCHEN_RECONCILIATION]: 'reports.kitchen_reconciliation',
  [REPORTS_PRODUCTION]: 'reports.production',
  [REPORTS_BUFFET]: 'reports.buffet',
  [REPORTS_LABOR_DASHBOARD]: 'reports.labor_dashboard',
  [REPORTS_LABOR_DAILY_COST]: 'reports.daily_labor_cost',
  [REPORTS_LABOR_OVERTIME]: 'reports.overtime',
  [REPORTS_LABOR_ATTENDANCE]: 'reports.attendance',
  [REPORTS_LABOR_PAYROLL_SUMMARY]: 'reports.payroll_summary',
  [REPORTS_LABOR_SCHEDULED_VS_ACTUAL]: 'reports.scheduled_vs_actual',
  [REPORTS_LABOR_SCHEDULE_ROSTER]: 'reports.schedule_roster',
};

const INVENTORY_PRINT_PREFIX = `${INVENTORY}/print/`;

/**
 * Permission module required to open a protected path.
 * Returns `undefined` when the path is ungated (`/clock`) or unknown.
 */
export const resolveRouteModule = (pathname: string): string | undefined => {
  const path = normalizePath(pathname);
  if (!path || path === CLOCK) return undefined;

  const leaf = LEAF_ROUTE_MODULES[path];
  if (leaf) return leaf;

  if (path.startsWith(INVENTORY_PRINT_PREFIX)) {
    return 'inventory';
  }

  if (path === REPORTS || path.startsWith(`${REPORTS}/`)) {
    if (path === REPORTS) return 'reports';
    return REPORT_PATH_MODULES[path] ?? 'reports';
  }

  const section = findSectionByPath(path);
  if (!section) return undefined;

  // Section indexes only redirect to a child URL, which carries the real module.
  if (path === section.base) {
    return undefined;
  }

  const child = path.slice(section.base.length + 1);
  if (!child || child.includes('/')) {
    return undefined;
  }

  const page = section.pages[child];
  if (!page || !isSectionPageEnabled(page)) {
    return undefined;
  }
  return page.module;
};

