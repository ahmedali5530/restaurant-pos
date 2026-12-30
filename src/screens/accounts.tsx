import {useMemo} from "react";
import {useParams} from "react-router";
import {useTranslation} from "react-i18next";
import {ChartOfAccounts} from "@/components/accounts/chart.of.accounts.tsx";
import {AccountGroups} from "@/components/accounts/account.groups.tsx";
import {JournalEntries} from "@/components/accounts/journal.entries.tsx";
import {GeneralLedger} from "@/components/accounts/general.ledger.tsx";
import {TrialBalance} from "@/components/accounts/trial.balance.tsx";
import {BalanceSheet} from "@/components/accounts/balance.sheet.tsx";
import {ProfitLoss} from "@/components/accounts/profit.loss.tsx";
import {CashFlow} from "@/components/accounts/cash.flow.tsx";
import {CustomerStatement} from "@/components/accounts/customer.statement.tsx";
import {SupplierStatement} from "@/components/accounts/supplier.statement.tsx";
import {DocumentTitle} from "@/components/common/document-title.tsx";
import {CardPageTitle} from "@/components/common/card.page.title.tsx";
import {filterPagesByBuildModule, firstPageKey} from "@/lib/build-modules.ts";

/** Stable permission codes stored in user roles — not translated labels. */
const ACCOUNTS_TAB_MODULES: Record<string, string> = {
  'chart-of-accounts': 'accounts.chart_of_accounts',
  'account-groups': 'accounts.account_groups',
  'journal-entries': 'accounts.journal_entries',
  'general-ledger': 'accounts.general_ledger',
  'trial-balance': 'accounts.trial_balance',
  'balance-sheet': 'accounts.balance_sheet',
  'profit-loss': 'accounts.profit_loss',
  'cash-flow': 'accounts.cash_flow',
  'customer-statement': 'accounts.customer_statement',
  'supplier-statement': 'accounts.supplier_statement',
};

export const AccountsScreen = () => {
  const {t} = useTranslation('accounts');
  const {t: tNav} = useTranslation('navigation');
  const {page} = useParams<{page: string}>();

  const pages = useMemo(() => filterPagesByBuildModule({
    'chart-of-accounts': {component: <ChartOfAccounts/>, title: t('tabs.chartOfAccounts')},
    'account-groups': {component: <AccountGroups/>, title: t('tabs.accountGroups')},
    'journal-entries': {component: <JournalEntries/>, title: t('tabs.journalEntries')},
    'general-ledger': {component: <GeneralLedger/>, title: t('tabs.generalLedger')},
    'trial-balance': {component: <TrialBalance/>, title: t('tabs.trialBalance')},
    'balance-sheet': {component: <BalanceSheet/>, title: t('tabs.balanceSheet')},
    'profit-loss': {component: <ProfitLoss/>, title: t('tabs.profitLoss')},
    'cash-flow': {component: <CashFlow/>, title: t('tabs.cashFlow')},
    'customer-statement': {component: <CustomerStatement/>, title: t('tabs.customerStatement')},
    'supplier-statement': {component: <SupplierStatement/>, title: t('tabs.supplierStatement')},
  }, ACCOUNTS_TAB_MODULES), [t]);

  const selectedKey = firstPageKey(pages, page);
  const active = pages[selectedKey];

  return (
    <>
      <DocumentTitle parts={[active?.title, tNav('sidebar.accounts')]} />
      <div data-testid="accounts-page">
        <div className="card">
          <CardPageTitle>{active?.title}</CardPageTitle>
          <div data-testid={`accounts-panel-${selectedKey}`}>
            {active?.component}
          </div>
        </div>
      </div>
    </>
  );
};
