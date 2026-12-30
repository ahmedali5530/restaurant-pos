import {useEffect, useMemo} from "react";
import {useParams} from "react-router";
import { useTranslation } from 'react-i18next';
import {InventoryItems} from "@/components/inventory/items/index.tsx";
import {InventorySuppliers} from "@/components/inventory/suppliers/index.tsx";
import {InventoryCategories} from "@/components/inventory/categories/index.tsx";
import {InventoryLocations} from "@/components/inventory/locations/index.tsx";
import {InventoryPurchaseOrders} from "@/components/inventory/purchase_orders/index.tsx";
import {InventoryPurchases} from "@/components/inventory/purchases/index.tsx";
import {InventoryPurchaseReturns} from "@/components/inventory/purchase_returns/index.tsx";
import {InventoryIssues} from "@/components/inventory/issues/index.tsx";
import {InventoryIssueReturns} from "@/components/inventory/issue_returns/index.tsx";
import {InventoryWastes} from "@/components/inventory/wastes/index.tsx";
import {InventoryAdjustments} from "@/components/inventory/adjustments/index.tsx";
import {InventorySummary} from "@/components/inventory/inventory/summary.tsx";
import {KitchenReconciliationScreen} from "@/components/inventory/kitchen_reconciliation/index.tsx";
import {InventoryStockTransfers} from "@/components/inventory/stock_transfers/index.tsx";
import {InventoryRecipes} from "@/components/inventory/recipes/index.tsx";
import {InventoryProduction} from "@/components/inventory/production/index.tsx";
import {InventoryProductionHistory} from "@/components/inventory/production_history/index.tsx";
import {BuffetMenus} from "@/components/inventory/buffet/menus/index.tsx";
import {BuffetSessions} from "@/components/inventory/buffet/sessions/index.tsx";
import {InventoryUnits} from "@/components/inventory/units/index.tsx";
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {CardPageTitle} from "@/components/common/card.page.title.tsx";
import {filterPagesByBuildModule, firstPageKey} from "@/lib/build-modules.ts";
import {useDB} from "@/api/db/db.ts";
import {ensureInventoryUomCatalog} from "@/lib/inventory/uom.catalog.ts";

/** Stable permission codes stored in user roles — not translated labels. */
const INVENTORY_TAB_MODULES: Record<string, string> = {
  inventory: 'inventory.current_inventory',
  items: 'inventory.items',
  units: 'inventory.items',
  suppliers: 'inventory.suppliers',
  categories: 'inventory.item_categories',
  locations: 'inventory.locations',
  // 'item-groups': 'inventory.item_groups',
  'purchase-orders': 'inventory.purchase_orders',
  purchases: 'inventory.purchases',
  'purchase-returns': 'inventory.purchase_returns',
  issues: 'inventory.issues',
  'issue-returns': 'inventory.issue_returns',
  wastes: 'inventory.wastes',
  adjustments: 'inventory.adjustments',
  'kitchen-reconciliation': 'inventory.kitchen_reconciliation',
  'stock-transfers': 'inventory.stock_transfers',
  'recipes': 'inventory.production_recipes',
  'production': 'inventory.production',
  'production-history': 'inventory.production_history',
  'buffet-menus': 'inventory.buffet_menus',
  'buffet-sessions': 'inventory.buffet_sessions',
};

export const Inventory = () => {
  const { t } = useTranslation('inventory');
  const { t: tNav } = useTranslation('navigation');
  const {page} = useParams<{page: string}>();
  const db = useDB();

  useEffect(() => {
    void ensureInventoryUomCatalog(db).catch(() => undefined);
  }, []);

  const pages = useMemo(() => filterPagesByBuildModule({
    'inventory': {component: <InventorySummary/>, title: t('tabs.inventory')},
    'items': {component: <InventoryItems/>, title: t('tabs.items')},
    'units': {component: <InventoryUnits/>, title: t('tabs.units')},
    'suppliers': {component: <InventorySuppliers/>, title: t('tabs.suppliers')},
    'categories': {component: <InventoryCategories/>, title: t('tabs.categories')},
    'locations': {component: <InventoryLocations/>, title: t('tabs.locations')},
    // 'item-groups': {component: <InventoryItemGroups/>, title: t('tabs.itemGroups')},
    'purchase-orders': {component: <InventoryPurchaseOrders/>, title: t('tabs.purchaseOrders')},
    'purchases': {component: <InventoryPurchases/>, title: t('tabs.purchases')},
    'purchase-returns': {component: <InventoryPurchaseReturns/>, title: t('tabs.purchaseReturns')},
    'issues': {component: <InventoryIssues/>, title: t('tabs.issues')},
    'issue-returns': {component: <InventoryIssueReturns/>, title: t('tabs.issueReturns')},
    'wastes': {component: <InventoryWastes/>, title: t('tabs.wastes')},
    'adjustments': {component: <InventoryAdjustments/>, title: t('tabs.adjustments')},
    'kitchen-reconciliation': {component: <KitchenReconciliationScreen/>, title: t('tabs.kitchenReconciliation')},
    'stock-transfers': {component: <InventoryStockTransfers/>, title: t('tabs.stockTransfers')},
    'recipes': {component: <InventoryRecipes/>, title: t('tabs.recipes')},
    'production': {component: <InventoryProduction/>, title: t('tabs.production')},
    'production-history': {component: <InventoryProductionHistory/>, title: t('tabs.productionHistory')},
    'buffet-menus': {component: <BuffetMenus/>, title: t('tabs.buffetMenus')},
    'buffet-sessions': {component: <BuffetSessions/>, title: t('tabs.buffetSessions')},
  }, INVENTORY_TAB_MODULES), [t]);

  const selectedKey = firstPageKey(pages, page);
  const active = pages[selectedKey];

  return (
    <>
      <DocumentTitle parts={[active?.title, tNav('sidebar.inventory')]} />
      <div data-testid="inventory-page">
        <div className="card">
          <CardPageTitle>{active?.title}</CardPageTitle>
          <div data-testid={`inventory-panel-${selectedKey}`}>
            {active?.component}
          </div>
        </div>
      </div>
    </>
  )
}
