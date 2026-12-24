import {useMemo} from "react";
import {useParams} from "react-router";
import { useTranslation } from 'react-i18next';
import {Delivery} from "@/screens/delivery/delivery.tsx";
import {DeliverySettings} from "@/screens/delivery/settings.tsx";
import {Layout} from "@/screens/partials/layout.tsx";
import {DeliveryAreas} from "@/screens/delivery/delivery.areas.tsx";
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {filterPagesByBuildModule, firstPageKey} from "@/lib/build-modules.ts";

/** Stable permission codes stored in user roles — not translated labels. */
const DELIVERY_TAB_MODULES: Record<string, string> = {
  delivery: 'delivery.orders',
  areas: 'delivery.areas',
  settings: 'delivery.settings',
};

export const Index = () => {
  const { t } = useTranslation('delivery');
  const { t: tNav } = useTranslation('navigation');
  const {page} = useParams<{page: string}>();

  const pages = useMemo(() => filterPagesByBuildModule({
    'delivery': {component: <Delivery/>, title: t('tabs.delivery')},
    'areas': {component: <DeliveryAreas/>, title: t('tabs.areas')},
    'settings': {component: <DeliverySettings/>, title: t('tabs.settings')},
  }, DELIVERY_TAB_MODULES), [t]);

  const selectedKey = firstPageKey(pages, page);
  const active = pages[selectedKey];

  return (
    <Layout overflowHidden>
      <DocumentTitle parts={[active?.title, tNav('sidebar.delivery')]} />
      <div data-testid="delivery-page" className="h-full min-h-0 flex flex-col">
        <div className="bg-surface-elevated shadow flex-1 min-h-0 overflow-auto flex flex-col">
          <div className="flex-1 min-h-0 h-full">
            {active?.component}
          </div>
        </div>
      </div>
    </Layout>
  )
}
