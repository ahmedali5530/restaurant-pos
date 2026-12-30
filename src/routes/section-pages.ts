import {isBuildModuleEnabled} from '@/lib/build-modules.ts';
import {
  ACCOUNTS,
  ADMIN,
  DELIVERY,
  HR,
  INTEGRATIONS,
  INVENTORY,
  LOYALTY,
} from '@/routes/posr.ts';

export type SectionPageDef = {
  module: string;
  buildModule?: string;
  enabled?: () => boolean;
};

export type SectionId = 'delivery' | 'inventory' | 'admin' | 'accounts' | 'hr' | 'integrations' | 'loyalty';

export type SectionDef = {
  id: SectionId;
  base: string;
  parentModule: string;
  pages: Record<string, SectionPageDef>;
};

const catalogPublishEnabled = () =>
  String(import.meta.env.VITE_CATALOG_PUBLISH_ENABLED || '').toLowerCase() === 'true';

/** Tab keys and permission modules — keep in sync with the section index screens. */
export const SECTION_DEFS: Record<SectionId, SectionDef> = {
  delivery: {
    id: 'delivery',
    base: DELIVERY,
    parentModule: 'delivery',
    pages: {
      delivery: {module: 'delivery.orders'},
      areas: {module: 'delivery.areas'},
      settings: {module: 'delivery.settings'},
    },
  },
  inventory: {
    id: 'inventory',
    base: INVENTORY,
    parentModule: 'inventory',
    pages: {
      inventory: {module: 'inventory.current_inventory'},
      items: {module: 'inventory.items'},
      units: {module: 'inventory.items'},
      suppliers: {module: 'inventory.suppliers'},
      categories: {module: 'inventory.item_categories'},
      locations: {module: 'inventory.locations'},
      'purchase-orders': {module: 'inventory.purchase_orders'},
      purchases: {module: 'inventory.purchases'},
      'purchase-returns': {module: 'inventory.purchase_returns'},
      issues: {module: 'inventory.issues'},
      'issue-returns': {module: 'inventory.issue_returns'},
      wastes: {module: 'inventory.wastes'},
      adjustments: {module: 'inventory.adjustments'},
      'kitchen-reconciliation': {module: 'inventory.kitchen_reconciliation'},
      'stock-transfers': {module: 'inventory.stock_transfers'},
      recipes: {module: 'inventory.production_recipes'},
      production: {module: 'inventory.production'},
      'production-history': {module: 'inventory.production_history'},
      'buffet-menus': {module: 'inventory.buffet_menus'},
      'buffet-sessions': {module: 'inventory.buffet_sessions'},
    },
  },
  admin: {
    id: 'admin',
    base: ADMIN,
    parentModule: 'admin',
    pages: {
      dishes: {module: 'admin.dishes'},
      availability: {module: 'admin.dishes'},
      menus: {module: 'admin.menus'},
      categories: {module: 'admin.categories'},
      modifier_groups: {module: 'admin.modifier_groups'},
      tables: {module: 'admin.tables'},
      qr_ordering: {module: 'admin.tables', buildModule: 'admin.qr_ordering'},
      floors: {module: 'admin.floors'},
      discounts: {module: 'admin.discounts'},
      coupons: {module: 'admin.coupons'},
      kitchens: {module: 'admin.kitchens'},
      workflows: {module: 'admin.workflows'},
      printers: {module: 'admin.printers'},
      print_settings: {module: 'admin.print_settings'},
      order_types: {module: 'admin.order_types'},
      payment_types: {module: 'admin.payment_types'},
      extras: {module: 'admin.extras'},
      taxes: {module: 'admin.taxes'},
      users: {module: 'admin.users'},
      automation_rules: {module: 'admin.automation_rules'},
      catalog_publish: {module: 'admin.catalog_publish', enabled: catalogPublishEnabled},
    },
  },
  accounts: {
    id: 'accounts',
    base: ACCOUNTS,
    parentModule: 'accounts',
    pages: {
      'chart-of-accounts': {module: 'accounts.chart_of_accounts'},
      'account-groups': {module: 'accounts.account_groups'},
      'journal-entries': {module: 'accounts.journal_entries'},
      'general-ledger': {module: 'accounts.general_ledger'},
      'trial-balance': {module: 'accounts.trial_balance'},
      'balance-sheet': {module: 'accounts.balance_sheet'},
      'profit-loss': {module: 'accounts.profit_loss'},
      'cash-flow': {module: 'accounts.cash_flow'},
      'customer-statement': {module: 'accounts.customer_statement'},
      'supplier-statement': {module: 'accounts.supplier_statement'},
    },
  },
  hr: {
    id: 'hr',
    base: HR,
    parentModule: 'hr',
    pages: {
      dashboard: {module: 'hr.dashboard'},
      attendance: {module: 'hr.attendance'},
      scheduling: {module: 'hr.scheduling'},
      employees: {module: 'hr.employees'},
      departments: {module: 'hr.departments'},
      positions: {module: 'hr.positions'},
      'cost-centers': {module: 'hr.cost_centers'},
      'pay-profiles': {module: 'hr.pay_profiles'},
      'pay-rules': {module: 'hr.pay_rules'},
      'payroll-periods': {module: 'hr.payroll_periods'},
      'payroll-runs': {module: 'hr.payroll_runs'},
      adjustments: {module: 'hr.adjustments'},
      leave: {module: 'hr.leave'},
      holidays: {module: 'hr.holidays'},
      documents: {module: 'hr.documents'},
      performance: {module: 'hr.performance'},
    },
  },
  integrations: {
    id: 'integrations',
    base: INTEGRATIONS,
    parentModule: 'integrations',
    pages: {
      providers: {module: 'integrations.providers'},
      configuration: {module: 'integrations.configuration'},
      health: {module: 'integrations.health'},
      queue: {module: 'integrations.queue'},
    },
  },
  loyalty: {
    id: 'loyalty',
    base: LOYALTY,
    parentModule: 'loyalty',
    pages: {
      customers: {module: 'loyalty.customers'},
      whatsapp: {module: 'loyalty.whatsapp'},
      program: {module: 'loyalty.program'},
      groups: {module: 'loyalty.groups'},
      campaigns: {module: 'loyalty.campaigns'},
      feedback: {module: 'loyalty.feedback'},
      reservations: {module: 'loyalty.reservations'},
    },
  },
};

export const SECTION_LIST = Object.values(SECTION_DEFS);

export const isSectionPageEnabled = (page: SectionPageDef): boolean => {
  if (page.enabled && !page.enabled()) return false;
  return isBuildModuleEnabled(page.buildModule ?? page.module);
};

export const enabledSectionPages = (section: SectionDef): string[] =>
  Object.keys(section.pages).filter((key) => isSectionPageEnabled(section.pages[key]));

export const firstEnabledSectionPage = (section: SectionDef): string | undefined =>
  enabledSectionPages(section)[0];

export const findSectionByPath = (pathname: string): SectionDef | undefined => {
  const path = normalizePath(pathname);
  return SECTION_LIST.find((section) => path === section.base || path.startsWith(`${section.base}/`));
};

export const normalizePath = (pathname: string): string => {
  if (!pathname) return '/';
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.replace(/\/+$/, '') || '/';
  }
  return pathname;
};
