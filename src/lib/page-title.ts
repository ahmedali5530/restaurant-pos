import type {TFunction} from 'i18next';
import {
  CLOCK,
  CLOSING,
  CUSTOMER_DISPLAY,
  DELIVERY,
  INVENTORY,
  KITCHEN,
  MENU,
  ORDER_DISPLAY,
  ORDERS,
  QUICK,
  REPORTS,
  SETTINGS,
  SUMMARY,
  TIP_DISTRIBUTION,
} from '@/routes/posr.ts';
import {findSectionByPath, normalizePath, type SectionId} from '@/routes/section-pages.ts';

type TitleRef = {ns: string; key: string};

const SECTION_TITLES: Record<SectionId, TitleRef> = {
  delivery: {ns: 'navigation', key: 'sidebar.delivery'},
  inventory: {ns: 'navigation', key: 'sidebar.inventory'},
  admin: {ns: 'navigation', key: 'sidebar.manage'},
  accounts: {ns: 'navigation', key: 'sidebar.accounts'},
  hr: {ns: 'navigation', key: 'sidebar.hr'},
  integrations: {ns: 'navigation', key: 'sidebar.integrations'},
  loyalty: {ns: 'navigation', key: 'sidebar.loyalty'},
};

const SECTION_PAGE_TITLES: Record<SectionId, Record<string, TitleRef>> = {
  delivery: {
    delivery: {ns: 'delivery', key: 'tabs.delivery'},
    areas: {ns: 'delivery', key: 'tabs.areas'},
    settings: {ns: 'delivery', key: 'tabs.settings'},
  },
  inventory: {
    inventory: {ns: 'inventory', key: 'tabs.inventory'},
    items: {ns: 'inventory', key: 'tabs.items'},
    units: {ns: 'inventory', key: 'tabs.units'},
    suppliers: {ns: 'inventory', key: 'tabs.suppliers'},
    categories: {ns: 'inventory', key: 'tabs.categories'},
    locations: {ns: 'inventory', key: 'tabs.locations'},
    'purchase-orders': {ns: 'inventory', key: 'tabs.purchaseOrders'},
    purchases: {ns: 'inventory', key: 'tabs.purchases'},
    'purchase-returns': {ns: 'inventory', key: 'tabs.purchaseReturns'},
    issues: {ns: 'inventory', key: 'tabs.issues'},
    'issue-returns': {ns: 'inventory', key: 'tabs.issueReturns'},
    wastes: {ns: 'inventory', key: 'tabs.wastes'},
    adjustments: {ns: 'inventory', key: 'tabs.adjustments'},
    'kitchen-reconciliation': {ns: 'inventory', key: 'tabs.kitchenReconciliation'},
    'stock-transfers': {ns: 'inventory', key: 'tabs.stockTransfers'},
    recipes: {ns: 'inventory', key: 'tabs.recipes'},
    production: {ns: 'inventory', key: 'tabs.production'},
    'production-history': {ns: 'inventory', key: 'tabs.productionHistory'},
    'buffet-menus': {ns: 'inventory', key: 'tabs.buffetMenus'},
    'buffet-sessions': {ns: 'inventory', key: 'tabs.buffetSessions'},
  },
  admin: {
    dishes: {ns: 'admin', key: 'tabs.dishes'},
    availability: {ns: 'admin', key: 'tabs.availability'},
    menus: {ns: 'admin', key: 'tabs.menus'},
    categories: {ns: 'admin', key: 'tabs.categories'},
    modifier_groups: {ns: 'admin', key: 'tabs.modifierGroups'},
    tables: {ns: 'admin', key: 'tabs.tables'},
    qr_ordering: {ns: 'admin', key: 'tabs.qrOrdering'},
    floors: {ns: 'admin', key: 'tabs.floors'},
    discounts: {ns: 'admin', key: 'tabs.discounts'},
    coupons: {ns: 'admin', key: 'tabs.coupons'},
    kitchens: {ns: 'admin', key: 'tabs.kitchens'},
    workflows: {ns: 'admin', key: 'tabs.workflows'},
    printers: {ns: 'admin', key: 'tabs.printers'},
    print_settings: {ns: 'admin', key: 'tabs.printSettings'},
    order_types: {ns: 'admin', key: 'tabs.orderTypes'},
    payment_types: {ns: 'admin', key: 'tabs.paymentTypes'},
    extras: {ns: 'admin', key: 'tabs.extras'},
    taxes: {ns: 'admin', key: 'tabs.taxes'},
    users: {ns: 'admin', key: 'tabs.users'},
    automation_rules: {ns: 'admin', key: 'tabs.automationRules'},
    catalog_publish: {ns: 'admin', key: 'tabs.catalogPublish'},
    security_alerts: {ns: 'admin', key: 'tabs.securityAlerts'},
  },
  accounts: {
    'chart-of-accounts': {ns: 'accounts', key: 'tabs.chartOfAccounts'},
    'account-groups': {ns: 'accounts', key: 'tabs.accountGroups'},
    'journal-entries': {ns: 'accounts', key: 'tabs.journalEntries'},
    'general-ledger': {ns: 'accounts', key: 'tabs.generalLedger'},
    'trial-balance': {ns: 'accounts', key: 'tabs.trialBalance'},
    'balance-sheet': {ns: 'accounts', key: 'tabs.balanceSheet'},
    'profit-loss': {ns: 'accounts', key: 'tabs.profitLoss'},
    'cash-flow': {ns: 'accounts', key: 'tabs.cashFlow'},
    'customer-statement': {ns: 'accounts', key: 'tabs.customerStatement'},
    'supplier-statement': {ns: 'accounts', key: 'tabs.supplierStatement'},
  },
  hr: {
    dashboard: {ns: 'hr', key: 'tabs.dashboard'},
    attendance: {ns: 'hr', key: 'tabs.attendance'},
    scheduling: {ns: 'hr', key: 'tabs.scheduling'},
    employees: {ns: 'hr', key: 'tabs.employees'},
    departments: {ns: 'hr', key: 'tabs.departments'},
    positions: {ns: 'hr', key: 'tabs.positions'},
    'cost-centers': {ns: 'hr', key: 'tabs.costCenters'},
    'pay-profiles': {ns: 'hr', key: 'tabs.payProfiles'},
    'pay-rules': {ns: 'hr', key: 'tabs.payRules'},
    'payroll-periods': {ns: 'hr', key: 'tabs.payrollPeriods'},
    'payroll-runs': {ns: 'hr', key: 'tabs.payrollRuns'},
    adjustments: {ns: 'hr', key: 'tabs.adjustments'},
    leave: {ns: 'hr', key: 'tabs.leave'},
    holidays: {ns: 'hr', key: 'tabs.holidays'},
    documents: {ns: 'hr', key: 'tabs.documents'},
    performance: {ns: 'hr', key: 'tabs.performance'},
  },
  integrations: {
    providers: {ns: 'integrations', key: 'tabs.providers'},
    configuration: {ns: 'integrations', key: 'tabs.configuration'},
    health: {ns: 'integrations', key: 'tabs.health'},
    queue: {ns: 'integrations', key: 'tabs.queue'},
  },
  loyalty: {
    customers: {ns: 'loyalty', key: 'tabs.customers'},
    whatsapp: {ns: 'loyalty', key: 'tabs.whatsapp'},
    program: {ns: 'loyalty', key: 'tabs.program'},
    groups: {ns: 'loyalty', key: 'tabs.groups'},
    campaigns: {ns: 'loyalty', key: 'tabs.campaigns'},
    feedback: {ns: 'loyalty', key: 'tabs.feedback'},
    reservations: {ns: 'loyalty', key: 'tabs.reservations'},
  },
};

/** Screens whose content already identifies the page, so no card title is shown. */
const UNTITLED_PATHS = new Set([
  QUICK,
  ORDERS,
  SUMMARY,
  KITCHEN,
  ORDER_DISPLAY,
  CLOSING,
  REPORTS,
  TIP_DISTRIBUTION,
  SETTINGS,
  CLOCK,
]);

export const isBareChromePath = (pathname: string): boolean => {
  const path = normalizePath(pathname);
  if (path === MENU || path === CUSTOMER_DISPLAY) return true;
  if (path.startsWith(`${INVENTORY}/print/`)) return true;
  if (path.startsWith(`${REPORTS}/`)) return true;
  return false;
};

const isDeliveryPath = (path: string): boolean =>
  path === DELIVERY || path.startsWith(`${DELIVERY}/`);

/** Shared shell padding on every in-app screen except Menu and print/report views. */
export const usesShellPadding = (pathname: string): boolean =>
  !isBareChromePath(pathname);

export const isUntitledChromePath = (pathname: string): boolean => {
  const path = normalizePath(pathname);
  if (isBareChromePath(path)) return true;
  if (UNTITLED_PATHS.has(path)) return true;
  return isDeliveryPath(path);
};

const translateTitle = (t: TFunction, ref: TitleRef): string =>
  String(t(ref.key, {ns: ref.ns}));

/** Visible card heading for section screens. Operational screens stay untitled. */
export const resolvePageTitle = (pathname: string, t: TFunction): string | null => {
  const path = normalizePath(pathname);
  if (isUntitledChromePath(path)) return null;

  const section = findSectionByPath(path);
  if (!section) return null;

  if (path === section.base) {
    return translateTitle(t, SECTION_TITLES[section.id]);
  }

  const child = path.slice(section.base.length + 1);
  const pageTitle = SECTION_PAGE_TITLES[section.id][child];
  if (pageTitle) return translateTitle(t, pageTitle);
  return translateTitle(t, SECTION_TITLES[section.id]);
};
