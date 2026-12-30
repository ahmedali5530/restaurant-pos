import { useMemo } from "react";
import { useParams } from "react-router";
import { AdminFloors } from "@/components/settings/floors";
import { AdminTables } from "@/components/settings/tables";
import { AdminSelfOrder } from "@/components/settings/self_order";
import { AdminDishes } from "@/components/settings/dishes";
import { AdminAvailability } from "@/components/settings/availability";
import { AdminCategories } from "@/components/settings/categories";
import { AdminModifierGroups } from "@/components/settings/modifier_groups";
import { AdminDiscounts } from "@/components/settings/discounts";
import { AdminKitchens } from "@/components/settings/kitchens";
import { AdminWorkflows } from "@/components/settings/workflows";
import { AdminPrinters } from "@/components/settings/printers";
import { AdminOrderTypes } from "@/components/settings/order_types";
import { AdminPaymentTypes } from "@/components/settings/payment_types";
import { AdminTaxes } from "@/components/settings/taxes";
import { AdminUsers } from "@/components/settings/users";
import { AdminAutomationRules } from "@/components/settings/automation_rules";
import { CatalogPublishPanel } from "@/components/settings/catalog_publish";
import {AdminMenus} from "@/components/settings/menu";
import {AdminPrints} from "@/components/settings/prints";
import { AdminExtras } from "@/components/settings/extras";
import { AdminCoupons } from "@/components/settings/coupons";
import {useTranslation} from 'react-i18next';
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {CardPageTitle} from "@/components/common/card.page.title.tsx";
import {filterPagesByBuildModule, firstPageKey} from "@/lib/build-modules.ts";

/** Build-time module ids (VITE_APP_MODULES / _EXCLUDE). qr_ordering is independent of tables. */
const ADMIN_TAB_BUILD_MODULES = {
  dishes: 'admin.dishes',
  availability: 'admin.dishes',
  menus: 'admin.menus',
  categories: 'admin.categories',
  modifier_groups: 'admin.modifier_groups',
  tables: 'admin.tables',
  qr_ordering: 'admin.qr_ordering',
  floors: 'admin.floors',
  discounts: 'admin.discounts',
  coupons: 'admin.coupons',
  kitchens: 'admin.kitchens',
  workflows: 'admin.workflows',
  printers: 'admin.printers',
  print_settings: 'admin.print_settings',
  order_types: 'admin.order_types',
  payment_types: 'admin.payment_types',
  extras: 'admin.extras',
  taxes: 'admin.taxes',
  users: 'admin.users',
  automation_rules: 'admin.automation_rules',
  catalog_publish: 'admin.catalog_publish',
} as const;

export const Admin = () => {
  const {page} = useParams<{page: string}>();
  const { t } = useTranslation('admin');
  const { t: tNav } = useTranslation('navigation');

  const pages = useMemo(() => {
    const catalogPublishEnabled =
      String(import.meta.env.VITE_CATALOG_PUBLISH_ENABLED || '').toLowerCase() === 'true';
    const all = {
      dishes: { component: <AdminDishes/>, title: t('tabs.dishes') },
      availability: { component: <AdminAvailability/>, title: t('tabs.availability') },
      menus: { component: <AdminMenus/>, title: t('tabs.menus') },
      categories: { component: <AdminCategories/>, title: t('tabs.categories') },
      modifier_groups: { component: <AdminModifierGroups/>, title: t('tabs.modifierGroups') },
      tables: { component: <AdminTables/>, title: t('tabs.tables') },
      qr_ordering: { component: <AdminSelfOrder/>, title: t('tabs.qrOrdering') },
      floors: { component: <AdminFloors/>, title: t('tabs.floors') },
      discounts: { component: <AdminDiscounts/>, title: t('tabs.discounts') },
      coupons: { component: <AdminCoupons/>, title: t('tabs.coupons') },
      kitchens: { component: <AdminKitchens/>, title: t('tabs.kitchens') },
      workflows: { component: <AdminWorkflows/>, title: t('tabs.workflows') },
      printers: { component: <AdminPrinters/>, title: t('tabs.printers') },
      print_settings: { component: <AdminPrints/>, title: t('tabs.printSettings') },
      order_types: { component: <AdminOrderTypes/>, title: t('tabs.orderTypes') },
      payment_types: { component: <AdminPaymentTypes/>, title: t('tabs.paymentTypes') },
      extras: { component: <AdminExtras/>, title: t('tabs.extras') },
      taxes: { component: <AdminTaxes/>, title: t('tabs.taxes') },
      users: { component: <AdminUsers/>, title: t('tabs.users') },
      automation_rules: { component: <AdminAutomationRules/>, title: t('tabs.automationRules') },
      ...(catalogPublishEnabled
        ? { catalog_publish: { component: <CatalogPublishPanel/>, title: t('tabs.catalogPublish') } }
        : {}),
    };
    return filterPagesByBuildModule(all, ADMIN_TAB_BUILD_MODULES);
  }, [t]);

  const selectedKey = firstPageKey(pages, page);
  const active = pages[selectedKey as keyof typeof pages];

  return (
    <>
      <DocumentTitle parts={[active?.title, tNav('sidebar.manage')]} />
      <div data-testid="admin-page">
        <div className="card">
          <CardPageTitle>{active?.title}</CardPageTitle>
          <div data-testid={`admin-panel-${selectedKey}`}>
            {active?.component}
          </div>
        </div>
      </div>
    </>
  )
}
