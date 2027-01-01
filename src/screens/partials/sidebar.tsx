import { useAtom } from "jotai";
import { appPage } from "@/store/jotai.ts";
import { cn } from "@/lib/utils.ts";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import {
  ADMIN,
  CLOSING,
  CLOCK,
  DELIVERY,
  INVENTORY,
  HR,
  KITCHEN,
  ORDER_DISPLAY,
  MENU,
  ORDERS,
  REPORTS,
  SETTINGS,
  INTEGRATIONS,
  LOYALTY,
  SUMMARY,
  TIP_DISTRIBUTION, ACCOUNTS, QUICK
} from "@/routes/posr.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";
import { getUserModules, moduleMatchCandidates } from "@/lib/access.rules.ts";
import { filterByBuildModule, isBuildModuleEnabled } from "@/lib/build-modules.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { useOverlayPresence } from "@/hooks/useOverlayPresence.ts";
import ScrollContainer from "react-indiana-drag-scroll";
import { useTranslation } from "react-i18next";
import { lockSession, logoutSession } from "@/lib/session.actions.ts";
import { applyNavChromeBackground, isNavChromeSectionArrival, navChromeScreenPath, preloadNavChromeImages } from "@/lib/nav-chrome.ts";
import { SecurityAlertsBadge } from "@/components/admin/security-alerts/alert-badge.tsx";
import { Focusable, TooltipTrigger } from "react-aria-components";
import { Tooltip } from "@/components/common/react-aria/tooltip.tsx";
import { type Icon, AddressBookIcon, ArrowCounterClockwiseIcon, ArrowsLeftRightIcon, BarcodeIcon, BookOpenIcon, BowlFoodIcon, BuildingIcon, CalendarCheckIcon, ChartBarIcon, ChartLineIcon, ChartPieIcon, ChatsIcon, ClipboardTextIcon, ClockIcon, ClockCounterClockwiseIcon, CloudArrowUpIcon, CookingPotIcon, EyeIcon, FactoryIcon, FileTextIcon, FolderOpenIcon, ForkKnifeIcon, GearIcon, GiftIcon, HeartIcon, HeartbeatIcon, IdentificationBadgeIcon, InvoiceIcon, ListIcon, ListBulletsIcon, ListChecksIcon, LockIcon, MapPinIcon, MegaphoneIcon, MoneyIcon, MonitorIcon, MotorcycleIcon, PackageIcon, PercentIcon, PlugIcon, PlusIcon, PowerIcon, PrinterIcon, QrCodeIcon, ReceiptIcon, RobotIcon, RulerIcon, ShoppingCartIcon, SignOutIcon, SlidersIcon, StackIcon, StarIcon, StorefrontIcon, TableIcon, TagIcon, TicketIcon, TrashIcon, TreeStructureIcon, TruckIcon, UmbrellaIcon, UserIcon, UsersIcon, WarehouseIcon, WrenchIcon } from "@phosphor-icons/react";
import {AppIcon} from "@/components/common/icons/app-icon.tsx";

const CATALOG_PUBLISH_ENABLED =
  String(import.meta.env.VITE_CATALOG_PUBLISH_ENABLED || '').toLowerCase() === 'true';

const SIDEBAR_NAV_TEST_IDS: Partial<Record<string, string>> = {
  [MENU]: 'nav-menu',
  [QUICK]: 'nav-quick',
  [ORDERS]: 'nav-orders',
  [SUMMARY]: 'nav-summary',
  [KITCHEN]: 'nav-kitchen',
  [ORDER_DISPLAY]: 'nav-order-display',
  [DELIVERY]: 'nav-delivery',
  [CLOSING]: 'nav-closing',
  [INVENTORY]: 'nav-inventory',
  [ADMIN]: 'nav-admin',
  [REPORTS]: 'nav-reports',
  [TIP_DISTRIBUTION]: 'nav-tip-distribution',
  [ACCOUNTS]: 'nav-accounts',
  [HR]: 'nav-hr',
  [INTEGRATIONS]: 'nav-integrations',
  [LOYALTY]: 'nav-loyalty',
};

const FLYOUT_SECTIONS = new Set([DELIVERY, INVENTORY, ADMIN, ACCOUNTS, HR, INTEGRATIONS, LOYALTY]);
const SEARCHABLE_SECTIONS = new Set([INVENTORY, ADMIN, HR]);

type FlyoutChildDef = {
  key: string;
  module: string;
  buildModule?: string;
  titleKey: string;
  ns: string;
  testIdPrefix: string;
  icon: Icon;
};

const DELIVERY_CHILDREN: FlyoutChildDef[] = [
  { key: 'delivery', module: 'delivery.orders', titleKey: 'tabs.delivery', ns: 'delivery', testIdPrefix: 'delivery-tab', icon: MotorcycleIcon },
  { key: 'areas', module: 'delivery.areas', titleKey: 'tabs.areas', ns: 'delivery', testIdPrefix: 'delivery-tab', icon: MapPinIcon },
  { key: 'settings', module: 'delivery.settings', titleKey: 'tabs.settings', ns: 'delivery', testIdPrefix: 'delivery-tab', icon: GearIcon },
];

const INVENTORY_CHILDREN: FlyoutChildDef[] = [
  { key: 'inventory', module: 'inventory.current_inventory', titleKey: 'tabs.inventory', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: WarehouseIcon },
  { key: 'items', module: 'inventory.items', titleKey: 'tabs.items', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: PackageIcon },
  { key: 'units', module: 'inventory.items', titleKey: 'tabs.units', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: RulerIcon },
  { key: 'suppliers', module: 'inventory.suppliers', titleKey: 'tabs.suppliers', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: TruckIcon },
  { key: 'categories', module: 'inventory.item_categories', titleKey: 'tabs.categories', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: TagIcon },
  { key: 'locations', module: 'inventory.locations', titleKey: 'tabs.locations', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: MapPinIcon },
  { key: 'purchase-orders', module: 'inventory.purchase_orders', titleKey: 'tabs.purchaseOrders', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: InvoiceIcon },
  { key: 'purchases', module: 'inventory.purchases', titleKey: 'tabs.purchases', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: ShoppingCartIcon },
  { key: 'purchase-returns', module: 'inventory.purchase_returns', titleKey: 'tabs.purchaseReturns', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: ArrowCounterClockwiseIcon },
  { key: 'issues', module: 'inventory.issues', titleKey: 'tabs.issues', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: SignOutIcon },
  { key: 'issue-returns', module: 'inventory.issue_returns', titleKey: 'tabs.issueReturns', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: ArrowCounterClockwiseIcon },
  { key: 'wastes', module: 'inventory.wastes', titleKey: 'tabs.wastes', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: TrashIcon },
  { key: 'adjustments', module: 'inventory.adjustments', titleKey: 'tabs.adjustments', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: SlidersIcon },
  { key: 'kitchen-reconciliation', module: 'inventory.kitchen_reconciliation', titleKey: 'tabs.kitchenReconciliation', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: CookingPotIcon },
  { key: 'stock-transfers', module: 'inventory.stock_transfers', titleKey: 'tabs.stockTransfers', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: ArrowsLeftRightIcon },
  { key: 'recipes', module: 'inventory.production_recipes', titleKey: 'tabs.recipes', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: BookOpenIcon },
  { key: 'production', module: 'inventory.production', titleKey: 'tabs.production', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: FactoryIcon },
  { key: 'production-history', module: 'inventory.production_history', titleKey: 'tabs.productionHistory', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: ClockCounterClockwiseIcon },
  { key: 'buffet-menus', module: 'inventory.buffet_menus', titleKey: 'tabs.buffetMenus', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: ForkKnifeIcon },
  { key: 'buffet-sessions', module: 'inventory.buffet_sessions', titleKey: 'tabs.buffetSessions', ns: 'inventory', testIdPrefix: 'inventory-tab', icon: CalendarCheckIcon },
];

const ADMIN_CHILDREN: FlyoutChildDef[] = [
  { key: 'dishes', module: 'admin.dishes', titleKey: 'tabs.dishes', ns: 'admin', testIdPrefix: 'admin-tab', icon: BowlFoodIcon },
  { key: 'availability', module: 'admin.dishes', titleKey: 'tabs.availability', ns: 'admin', testIdPrefix: 'admin-tab', icon: EyeIcon },
  { key: 'menus', module: 'admin.menus', titleKey: 'tabs.menus', ns: 'admin', testIdPrefix: 'admin-tab', icon: BookOpenIcon },
  { key: 'categories', module: 'admin.categories', titleKey: 'tabs.categories', ns: 'admin', testIdPrefix: 'admin-tab', icon: TagIcon },
  { key: 'modifier_groups', module: 'admin.modifier_groups', titleKey: 'tabs.modifierGroups', ns: 'admin', testIdPrefix: 'admin-tab', icon: StackIcon },
  { key: 'tables', module: 'admin.tables', titleKey: 'tabs.tables', ns: 'admin', testIdPrefix: 'admin-tab', icon: TableIcon },
  { key: 'qr_ordering', module: 'admin.tables', buildModule: 'admin.qr_ordering', titleKey: 'tabs.qrOrdering', ns: 'admin', testIdPrefix: 'admin-tab', icon: QrCodeIcon },
  { key: 'floors', module: 'admin.floors', titleKey: 'tabs.floors', ns: 'admin', testIdPrefix: 'admin-tab', icon: BuildingIcon },
  { key: 'discounts', module: 'admin.discounts', titleKey: 'tabs.discounts', ns: 'admin', testIdPrefix: 'admin-tab', icon: PercentIcon },
  { key: 'coupons', module: 'admin.coupons', titleKey: 'tabs.coupons', ns: 'admin', testIdPrefix: 'admin-tab', icon: TicketIcon },
  { key: 'kitchens', module: 'admin.kitchens', titleKey: 'tabs.kitchens', ns: 'admin', testIdPrefix: 'admin-tab', icon: CookingPotIcon },
  { key: 'workflows', module: 'admin.workflows', titleKey: 'tabs.workflows', ns: 'admin', testIdPrefix: 'admin-tab', icon: TreeStructureIcon },
  { key: 'printers', module: 'admin.printers', titleKey: 'tabs.printers', ns: 'admin', testIdPrefix: 'admin-tab', icon: PrinterIcon },
  { key: 'print_settings', module: 'admin.print_settings', titleKey: 'tabs.printSettings', ns: 'admin', testIdPrefix: 'admin-tab', icon: FileTextIcon },
  { key: 'order_types', module: 'admin.order_types', titleKey: 'tabs.orderTypes', ns: 'admin', testIdPrefix: 'admin-tab', icon: ListBulletsIcon },
  { key: 'payment_types', module: 'admin.payment_types', titleKey: 'tabs.paymentTypes', ns: 'admin', testIdPrefix: 'admin-tab', icon: MoneyIcon },
  { key: 'extras', module: 'admin.extras', titleKey: 'tabs.extras', ns: 'admin', testIdPrefix: 'admin-tab', icon: PlusIcon },
  { key: 'taxes', module: 'admin.taxes', titleKey: 'tabs.taxes', ns: 'admin', testIdPrefix: 'admin-tab', icon: ReceiptIcon },
  { key: 'users', module: 'admin.users', titleKey: 'tabs.users', ns: 'admin', testIdPrefix: 'admin-tab', icon: UsersIcon },
  { key: 'automation_rules', module: 'admin.automation_rules', titleKey: 'tabs.automationRules', ns: 'admin', testIdPrefix: 'admin-tab', icon: RobotIcon },
  { key: 'catalog_publish', module: 'admin.catalog_publish', titleKey: 'tabs.catalogPublish', ns: 'admin', testIdPrefix: 'admin-tab', icon: CloudArrowUpIcon },
];

const ACCOUNTS_CHILDREN: FlyoutChildDef[] = [
  { key: 'chart-of-accounts', module: 'accounts.chart_of_accounts', titleKey: 'tabs.chartOfAccounts', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: TreeStructureIcon },
  { key: 'account-groups', module: 'accounts.account_groups', titleKey: 'tabs.accountGroups', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: StackIcon },
  { key: 'journal-entries', module: 'accounts.journal_entries', titleKey: 'tabs.journalEntries', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: BookOpenIcon },
  { key: 'general-ledger', module: 'accounts.general_ledger', titleKey: 'tabs.generalLedger', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: FileTextIcon },
  { key: 'trial-balance', module: 'accounts.trial_balance', titleKey: 'tabs.trialBalance', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: ChartBarIcon },
  { key: 'balance-sheet', module: 'accounts.balance_sheet', titleKey: 'tabs.balanceSheet', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: ChartPieIcon },
  { key: 'profit-loss', module: 'accounts.profit_loss', titleKey: 'tabs.profitLoss', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: ChartLineIcon },
  { key: 'cash-flow', module: 'accounts.cash_flow', titleKey: 'tabs.cashFlow', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: MoneyIcon },
  { key: 'customer-statement', module: 'accounts.customer_statement', titleKey: 'tabs.customerStatement', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: UserIcon },
  { key: 'supplier-statement', module: 'accounts.supplier_statement', titleKey: 'tabs.supplierStatement', ns: 'accounts', testIdPrefix: 'accounts-tab', icon: TruckIcon },
];

const HR_CHILDREN: FlyoutChildDef[] = [
  { key: 'dashboard', module: 'hr.dashboard', titleKey: 'tabs.dashboard', ns: 'hr', testIdPrefix: 'hr-tab', icon: ChartPieIcon },
  { key: 'attendance', module: 'hr.attendance', titleKey: 'tabs.attendance', ns: 'hr', testIdPrefix: 'hr-tab', icon: ClockIcon },
  { key: 'scheduling', module: 'hr.scheduling', titleKey: 'tabs.scheduling', ns: 'hr', testIdPrefix: 'hr-tab', icon: CalendarCheckIcon },
  { key: 'employees', module: 'hr.employees', titleKey: 'tabs.employees', ns: 'hr', testIdPrefix: 'hr-tab', icon: IdentificationBadgeIcon },
  { key: 'departments', module: 'hr.departments', titleKey: 'tabs.departments', ns: 'hr', testIdPrefix: 'hr-tab', icon: BuildingIcon },
  { key: 'positions', module: 'hr.positions', titleKey: 'tabs.positions', ns: 'hr', testIdPrefix: 'hr-tab', icon: UsersIcon },
  { key: 'cost-centers', module: 'hr.cost_centers', titleKey: 'tabs.costCenters', ns: 'hr', testIdPrefix: 'hr-tab', icon: TreeStructureIcon },
  { key: 'pay-profiles', module: 'hr.pay_profiles', titleKey: 'tabs.payProfiles', ns: 'hr', testIdPrefix: 'hr-tab', icon: InvoiceIcon },
  { key: 'pay-rules', module: 'hr.pay_rules', titleKey: 'tabs.payRules', ns: 'hr', testIdPrefix: 'hr-tab', icon: SlidersIcon },
  { key: 'payroll-periods', module: 'hr.payroll_periods', titleKey: 'tabs.payrollPeriods', ns: 'hr', testIdPrefix: 'hr-tab', icon: CalendarCheckIcon },
  { key: 'payroll-runs', module: 'hr.payroll_runs', titleKey: 'tabs.payrollRuns', ns: 'hr', testIdPrefix: 'hr-tab', icon: MoneyIcon },
  { key: 'adjustments', module: 'hr.adjustments', titleKey: 'tabs.adjustments', ns: 'hr', testIdPrefix: 'hr-tab', icon: SlidersIcon },
  { key: 'leave', module: 'hr.leave', titleKey: 'tabs.leave', ns: 'hr', testIdPrefix: 'hr-tab', icon: UmbrellaIcon },
  { key: 'holidays', module: 'hr.holidays', titleKey: 'tabs.holidays', ns: 'hr', testIdPrefix: 'hr-tab', icon: GiftIcon },
  { key: 'documents', module: 'hr.documents', titleKey: 'tabs.documents', ns: 'hr', testIdPrefix: 'hr-tab', icon: FolderOpenIcon },
  { key: 'performance', module: 'hr.performance', titleKey: 'tabs.performance', ns: 'hr', testIdPrefix: 'hr-tab', icon: StarIcon },
];

const INTEGRATIONS_CHILDREN: FlyoutChildDef[] = [
  { key: 'providers', module: 'integrations.providers', titleKey: 'tabs.providers', ns: 'integrations', testIdPrefix: 'integrations-tab', icon: PlugIcon },
  { key: 'configuration', module: 'integrations.configuration', titleKey: 'tabs.configuration', ns: 'integrations', testIdPrefix: 'integrations-tab', icon: GearIcon },
  { key: 'health', module: 'integrations.health', titleKey: 'tabs.health', ns: 'integrations', testIdPrefix: 'integrations-tab', icon: HeartbeatIcon },
  { key: 'queue', module: 'integrations.queue', titleKey: 'tabs.queue', ns: 'integrations', testIdPrefix: 'integrations-tab', icon: ListChecksIcon },
];

const LOYALTY_CHILDREN: FlyoutChildDef[] = [
  { key: 'customers', module: 'loyalty.customers', titleKey: 'tabs.customers', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: AddressBookIcon },
  { key: 'whatsapp', module: 'loyalty.whatsapp', titleKey: 'tabs.whatsapp', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: ChatsIcon },
  { key: 'program', module: 'loyalty.program', titleKey: 'tabs.program', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: StarIcon },
  { key: 'groups', module: 'loyalty.groups', titleKey: 'tabs.groups', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: UsersIcon },
  { key: 'campaigns', module: 'loyalty.campaigns', titleKey: 'tabs.campaigns', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: MegaphoneIcon },
  { key: 'feedback', module: 'loyalty.feedback', titleKey: 'tabs.feedback', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: QrCodeIcon },
  { key: 'reservations', module: 'loyalty.reservations', titleKey: 'tabs.reservations', ns: 'loyalty', testIdPrefix: 'loyalty-tab', icon: CalendarCheckIcon },
];

const SECTION_CHILDREN: Record<string, FlyoutChildDef[]> = {
  [DELIVERY]: DELIVERY_CHILDREN,
  [INVENTORY]: INVENTORY_CHILDREN,
  [ADMIN]: ADMIN_CHILDREN,
  [ACCOUNTS]: ACCOUNTS_CHILDREN,
  [HR]: HR_CHILDREN,
  [INTEGRATIONS]: INTEGRATIONS_CHILDREN,
  [LOYALTY]: LOYALTY_CHILDREN,
};

const SECTION_TITLE_KEYS: Record<string, string> = {
  [DELIVERY]: 'sidebar.delivery',
  [INVENTORY]: 'sidebar.inventory',
  [ADMIN]: 'sidebar.manage',
  [ACCOUNTS]: 'sidebar.accounts',
  [HR]: 'sidebar.hr',
  [INTEGRATIONS]: 'sidebar.integrations',
  [LOYALTY]: 'sidebar.loyalty',
};

export function isPathActive(pathname: string, link: string) {
  return pathname === link || pathname.startsWith(`${link}/`);
}

function childPath(sectionLink: string, key: string) {
  return `${sectionLink}/${key}`;
}

/** Survives rare shell remounts; the rail normally stays mounted across in-app navigation. */
let persistedFlyoutSection: string | null = null;

export const Sidebar = () => {
  const [page, setPage] = useAtom(appPage);
  const { t } = useTranslation(['navigation', 'common', 'inventory', 'admin', 'delivery', 'accounts', 'hr', 'integrations', 'loyalty']);
  const location = useLocation();
  const pathInfo = location.pathname;

  const navigation = useNavigate();
  const { protectAction } = useSecurity();

  const [openSection, setOpenSectionState] = useState<string | null>(persistedFlyoutSection);
  const [flyoutQuery, setFlyoutQuery] = useState('');
  const setOpenSection = (section: string | null) => {
    persistedFlyoutSection = section;
    setOpenSectionState(section);
  };
  const railRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const pendingChromePath = useRef<string | null>(null);
  const flyoutPresence = useOverlayPresence(Boolean(openSection), 180);
  const lastFlyoutSectionRef = useRef<string | null>(openSection);
  if (openSection) {
    lastFlyoutSectionRef.current = openSection;
  }
  const flyoutSection = openSection ?? lastFlyoutSectionRef.current;

  const closeFlyout = () => {
    setOpenSection(null);
    setFlyoutQuery('');
  };

  const logout = () => {
    closeFlyout();
    void logoutSession(setPage, navigation);
  }

  const lock = () => {
    void protectAction(() => {
      closeFlyout();
      lockSession(setPage, navigation);
    }, {
      description: getAccessRuleChildLabel('settings.access_control'),
      module: 'settings.access_control',
    });
  }

  const allSidebarItems = useMemo(() => [
    { title: t('sidebar.menu'), icon: <ListIcon size={24} />, link: MENU, role: 'menu' },
    { title: t('sidebar.quickOrder'), icon: <BarcodeIcon size={24} />, link: QUICK, role: 'menu', buildModule: 'quick' },
    { title: t('sidebar.orders'), icon: <ListBulletsIcon size={24} />, link: ORDERS, role: 'orders' },
    { title: t('sidebar.summary'), icon: <ClipboardTextIcon size={24} />, link: SUMMARY, role: 'summary' },
    { title: t('sidebar.kitchen'), icon: <ForkKnifeIcon size={24} />, link: KITCHEN, role: 'kitchen' },
    { title: t('sidebar.orderDisplay'), icon: <MonitorIcon size={24} />, link: ORDER_DISPLAY, role: 'order_display' },
    { title: t('sidebar.delivery'), icon: <MotorcycleIcon size={24} />, link: DELIVERY, role: 'delivery' },
    { title: t('sidebar.closing'), icon: <StorefrontIcon size={24} />, link: CLOSING, role: 'closing' },
    { title: t('sidebar.inventory'), icon: <WarehouseIcon size={24} />, link: INVENTORY, role: 'inventory' },
    { title: t('sidebar.manage'), icon: <GearIcon size={24} />, link: ADMIN, role: 'admin' },
    { title: t('sidebar.reports'), icon: <ChartLineIcon size={24} />, link: REPORTS, role: 'reports' },
    { title: t('sidebar.tipDist'), icon: <ChartBarIcon size={24} />, link: TIP_DISTRIBUTION, role: 'tips' },
    { title: t('sidebar.accounts'), icon: <ReceiptIcon size={24} />, link: ACCOUNTS, role: 'accounts' },
    { title: t('sidebar.hr'), icon: <UsersIcon size={24} />, link: HR, role: 'hr' },
    { title: t('sidebar.integrations'), icon: <PlugIcon size={24} />, link: INTEGRATIONS, role: 'integrations' },
    { title: t('sidebar.loyalty'), icon: <HeartIcon size={24} />, link: LOYALTY, role: 'loyalty' },
  ], [t]);

  const userRoles = getUserModules(page.user);
  const hasModuleAccess = (moduleId?: string) => {
    if (!moduleId) return true;
    return moduleMatchCandidates(moduleId).some((candidate) => userRoles.includes(candidate));
  };
  const sidebarItems = useMemo(
    () => filterByBuildModule(allSidebarItems, (item) => item.buildModule ?? item.role),
    [allSidebarItems],
  );
  const showSettings = isBuildModuleEnabled('settings');

  const flyoutChildren = useMemo(() => {
    if (!flyoutSection) return [];
    const defs = SECTION_CHILDREN[flyoutSection] ?? [];
    return defs
      .filter((child) => {
        if (child.key === 'catalog_publish' && !CATALOG_PUBLISH_ENABLED) return false;
        return isBuildModuleEnabled(child.buildModule ?? child.module);
      })
      .map((child) => ({
        ...child,
        title: t(child.titleKey, { ns: child.ns }),
        path: childPath(flyoutSection, child.key),
        testId: `${child.testIdPrefix}-${child.key}`,
      }));
  }, [flyoutSection, t]);

  const filteredChildren = useMemo(() => {
    const query = flyoutQuery.trim().toLowerCase();
    if (!query) return flyoutChildren;
    return flyoutChildren.filter((child) => child.title.toLowerCase().includes(query));
  }, [flyoutChildren, flyoutQuery]);

  const rotateChromeTo = (path: string) => {
    pendingChromePath.current = path;
    preloadNavChromeImages(page.navChromeImages);
    applyNavChromeBackground(path, page.navChromeImages);
  };

  useLayoutEffect(() => {
    preloadNavChromeImages(page.navChromeImages);
    const pending = pendingChromePath.current;
    if (pending) {
      const current = navChromeScreenPath(pathInfo);
      const target = navChromeScreenPath(pending);
      if (current === target || isNavChromeSectionArrival(target, current)) {
        pendingChromePath.current = null;
        applyNavChromeBackground(pathInfo, page.navChromeImages);
        return;
      }
      applyNavChromeBackground(pending, page.navChromeImages);
      return;
    }
    applyNavChromeBackground(pathInfo, page.navChromeImages);
  }, [pathInfo, page.navChromeImages, page.brand, page.customPrimary, page.theme]);

  useEffect(() => {
    if (!openSection) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeFlyout();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (railRef.current?.contains(target) || flyoutRef.current?.contains(target)) return;
      closeFlyout();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [openSection]);

  const onRailClick = (item: { link: string; role: string }) => {
    if (FLYOUT_SECTIONS.has(item.link)) {
      if (openSection === item.link) {
        closeFlyout();
        return;
      }
      setFlyoutQuery('');
      setOpenSection(item.link);
      if (!isPathActive(pathInfo, item.link)) {
        rotateChromeTo(item.link);
        navigation(item.link);
      }
      return;
    }

    closeFlyout();
    if (item.link === REPORTS) {
      rotateChromeTo(REPORTS);
      navigation(REPORTS);
      return;
    }
    rotateChromeTo(item.link);
    navigation(item.link);
  };

  const onChildClick = (path: string) => {
    rotateChromeTo(path);
    navigation(path);
    closeFlyout();
  };

  const onSecurityAlertsBadgeClick = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    closeFlyout();
    rotateChromeTo('/admin/security_alerts');
    navigation('/admin/security_alerts');
  };

  return (
    <>
      <div
        ref={railRef}
        className="relative flex flex-col h-full min-h-0 items-center sidebar border border-y-0 border-border bg-surface-elevated/50 backdrop-blur text-foreground w-16"
      >
      <div className="w-full flex-1 min-h-0">
        <ScrollContainer className="h-full" hideScrollbars={false}>
          <div className="p-1 flex flex-col gap-0.5">
            {sidebarItems.map(item => {
              const accessible = hasModuleAccess(item.role);
              const active = isPathActive(pathInfo, item.link);
              const flyoutOpen = openSection === item.link;
              return (
                <TooltipTrigger key={item.link} delay={0} closeDelay={0}>
                  <Focusable>
                    <button
                      type="button"
                      data-testid={SIDEBAR_NAV_TEST_IDS[item.link] ?? undefined}
                      aria-label={item.title}
                      aria-expanded={FLYOUT_SECTIONS.has(item.link) ? flyoutOpen : undefined}
                      title={accessible ? undefined : t('sidebar.requiresApproval', {
                        defaultValue: 'Requires manager approval',
                      })}
                      onClick={() => onRailClick(item)}
                      className={cn(
                        'relative flex items-center justify-center cursor-pointer p-1.5 rounded-xl pressable no-underline w-full text-foreground min-h-9',
                        active || flyoutOpen ? 'shadow-xl bg-gradient active:shadow-none' : 'border-[3px] border-transparent'
                      )}
                      style={{
                        '--padding': '0.5rem'
                      } as CSSProperties}
                    >
                      <span className={cn('flex items-center justify-center', !accessible && 'opacity-50 grayscale blur-[1.5px]')}>
                        <span className="icon text-current">{item.icon}</span>
                      </span>
                      {!accessible && (
                        <LockIcon className="absolute top-0.5 end-0.5 text-[9px] text-muted" aria-hidden="true" />
                      )}
                      {item.link === ADMIN && (
                        <SecurityAlertsBadge onClick={onSecurityAlertsBadgeClick} />
                      )}
                    </button>
                  </Focusable>
                  <Tooltip placement="right">{item.title}</Tooltip>
                </TooltipTrigger>
              );
            })}
          </div>
        </ScrollContainer>
      </div>
      <div className="flex flex-col gap-1 w-full p-1 shrink-0">
        <div className="flex flex-col gap-0.5">
          {showSettings ? (
            <TooltipTrigger delay={0} closeDelay={0}>
              <Focusable>
                <button
                  type="button"
                  data-testid="nav-settings"
                  aria-label={t('sidebar.settings')}
                  onClick={() => {
                    closeFlyout();
                    if (!isPathActive(pathInfo, SETTINGS)) {
                      rotateChromeTo(SETTINGS);
                    }
                    navigation(SETTINGS);
                  }}
                  className={cn(
                    'relative flex items-center justify-center cursor-pointer p-1.5 rounded-xl pressable w-full min-h-9',
                    isPathActive(pathInfo, SETTINGS) ? 'shadow-xl bg-gradient' : 'border-[3px] border-transparent'
                  )}
                >
                  <WrenchIcon size={24} />
                </button>
              </Focusable>
              <Tooltip placement="right">{t('sidebar.settings')}</Tooltip>
            </TooltipTrigger>
          ) : null}
          <TooltipTrigger delay={0} closeDelay={0}>
            <Focusable>
              <NavLink
                to={CLOCK}
                data-testid="nav-clock"
                aria-label={t('sidebar.clock')}
                onClick={() => {
                  closeFlyout();
                  if (!isPathActive(pathInfo, CLOCK)) {
                    rotateChromeTo(CLOCK);
                  }
                }}
                className={cn(
                  'relative flex items-center justify-center cursor-pointer p-1.5 rounded-xl pressable w-full min-h-9 no-underline text-foreground',
                  isPathActive(pathInfo, CLOCK) ? 'shadow-xl bg-gradient' : 'border-[3px] border-transparent'
                )}
              >
                <UserIcon size={24} />
              </NavLink>
            </Focusable>
            <Tooltip placement="right">{t('sidebar.clock')}</Tooltip>
          </TooltipTrigger>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <IconTooltipButton
            label={t('common:actions.lock')}
            variant="primary"
            onClick={lock}
            data-testid="nav-lock"
          >
            <LockIcon size={24} />
          </IconTooltipButton>
          <IconTooltipButton
            label={t('common:actions.logout')}
            variant="danger"
            onClick={logout}
            data-testid="nav-logout"
          >
            <PowerIcon size={24} />
          </IconTooltipButton>
        </div>
      </div>
      </div>

      {flyoutPresence.mounted && flyoutSection && (
        <div
          ref={flyoutRef}
          data-testid="nav-flyout"
          data-state={flyoutPresence.state}
          role="dialog"
          aria-label={t(SECTION_TITLE_KEYS[flyoutSection] ?? 'sidebar.manage')}
          className="nav-flyout absolute z-50 start-16 top-0 bottom-0 w-72 rounded-none border-y-0 border-e border-border shadow-xl flex flex-col overflow-hidden"
        >
          <div className="nav-chrome-bg-clip" aria-hidden="true">
            <div className="nav-chrome-bg" />
            <div className="nav-chrome-frost" />
          </div>
          <div className="relative z-10 flex items-center justify-between gap-2 px-3 py-3 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground truncate">
              {t(SECTION_TITLE_KEYS[flyoutSection] ?? 'sidebar.manage')}
            </h2>
            <button
              type="button"
              className="text-muted hover:text-foreground text-sm px-2 py-1 rounded-lg"
              aria-label={t('flyout.collapse')}
              onClick={closeFlyout}
            >
              {t('flyout.close')}
            </button>
          </div>
          {SEARCHABLE_SECTIONS.has(flyoutSection) && (
            <div className="relative z-10 px-3 pt-3">
              <div>
                <Input
                  value={flyoutQuery}
                  onChange={(event) => setFlyoutQuery(event.target.value)}
                  placeholder={t('flyout.search')}
                  aria-label={t('flyout.search')}
                  data-testid="nav-flyout-search"
                  autoFocus
                />
              </div>
            </div>
          )}
          <ScrollContainer className="relative z-10 flex-1 min-h-0 overflow-auto px-2 py-2" hideScrollbars={false}>
            <div className="flex flex-col gap-0.5">
              {filteredChildren.length === 0 ? (
                <p className="px-2 py-3 text-sm text-muted">{t('common:table.noResults')}</p>
              ) : filteredChildren.map((child) => {
                const accessible = hasModuleAccess(child.module);
                const active = isPathActive(pathInfo, child.path);
                return (
                  <button
                    type="button"
                    key={child.path}
                    data-testid={child.testId}
                    title={accessible ? undefined : t('sidebar.requiresApproval', {
                      defaultValue: 'Requires manager approval',
                    })}
                    onClick={() => onChildClick(child.path)}
                    className={cn(
                      'relative flex items-center gap-3 w-full rounded-xl px-3 py-2 text-start text-sm',
                      active ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-surface'
                    )}
                  >
                    <span className={cn('flex items-center gap-3 min-w-0 flex-1', !accessible && 'opacity-50 grayscale')}>
                      <AppIcon icon={child.icon} className="w-5 h-5 shrink-0" />
                      <span className="truncate">{child.title}</span>
                    </span>
                    {!accessible && (
                      <LockIcon className="text-[10px] text-muted shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </ScrollContainer>
        </div>
      )}
    </>
  )
}
