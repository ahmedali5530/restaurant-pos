import {useMemo} from "react";
import {useParams} from "react-router";
import {useTranslation} from "react-i18next";
import {AdminCustomers} from "@/components/settings/customers";
import {LoyaltyWhatsapp} from "@/screens/loyalty/whatsapp.tsx";
import {LoyaltyProgramPanel} from "@/components/loyalty/program.tsx";
import {LoyaltyGroupsPanel} from "@/components/loyalty/groups.tsx";
import {LoyaltyCampaignsPanel} from "@/components/loyalty/campaigns.tsx";
import {LoyaltyFeedbackPanel} from "@/components/loyalty/feedback.tsx";
import {ReservationsList} from "@/components/reservations/list.tsx";
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {CardPageTitle} from "@/components/common/card.page.title.tsx";
import {filterPagesByBuildModule, firstPageKey} from "@/lib/build-modules.ts";
import {cn} from "@/lib/utils.ts";

/** Stable permission codes stored in user roles — not translated labels. */
export const LOYALTY_TAB_MODULES: Record<string, string> = {
  customers: "loyalty.customers",
  whatsapp: "loyalty.whatsapp",
  program: "loyalty.program",
  groups: "loyalty.groups",
  campaigns: "loyalty.campaigns",
  feedback: "loyalty.feedback",
  reservations: "loyalty.reservations",
};

export const LoyaltyScreen = () => {
  const {t} = useTranslation("loyalty");
  const {t: tNav} = useTranslation("navigation");
  const {page} = useParams<{page: string}>();

  const pages = useMemo(() => filterPagesByBuildModule({
    customers: {component: <AdminCustomers/>, title: t("tabs.customers")},
    whatsapp: {component: <LoyaltyWhatsapp/>, title: t("tabs.whatsapp")},
    program: {component: <LoyaltyProgramPanel/>, title: t("tabs.program")},
    groups: {component: <LoyaltyGroupsPanel/>, title: t("tabs.groups")},
    campaigns: {component: <LoyaltyCampaignsPanel/>, title: t("tabs.campaigns")},
    feedback: {component: <LoyaltyFeedbackPanel/>, title: t("tabs.feedback")},
    reservations: {component: <ReservationsList/>, title: t("tabs.reservations")},
  }, LOYALTY_TAB_MODULES), [t]);

  const selectedKey = firstPageKey(pages, page);
  const active = pages[selectedKey];
  const fillInbox = selectedKey === "whatsapp";

  return (
    <>
      <DocumentTitle parts={[active?.title, tNav("sidebar.loyalty")]} />
      <div
        data-testid="loyalty-page"
        className={cn(fillInbox && "flex h-full min-h-0 flex-col")}
      >
        <div className={cn("card", fillInbox && "flex h-full min-h-0 flex-col")}>
          <CardPageTitle>{active?.title}</CardPageTitle>
          <div
            data-testid={`loyalty-panel-${selectedKey}`}
            className={cn(fillInbox && "flex min-h-0 flex-1 flex-col")}
          >
            {active?.component}
          </div>
        </div>
      </div>
    </>
  );
};
