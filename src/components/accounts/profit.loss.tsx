import {useEffect, useMemo, useState} from "react";
import dayjs, {type Dayjs} from "dayjs";
import {useTranslation} from "react-i18next";
import {DateTimePicker} from "@/components/common/antd/datetime.picker.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {Loader} from "@/components/common/loader/loader.tsx";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {formatMoney} from "@/components/accounts/account.constants.ts";
import {getAccountHeadType, toQueryDateTime} from "@/components/accounts/reports.utils.ts";
import {POSTED_ENTRY_FILTER} from "@/api/reports/accounts/shared.ts";

interface ProfitLossRow {
  account: {
    code: string;
    name: string;
    account_type?: string;
    group?: {head_type?: string};
  };
  group?: {head_type?: string};
  total_debit: number;
  total_credit: number;
}

export const ProfitLoss = () => {
  const {t} = useTranslation('accounts');
  const db = useDB();
  const [rows, setRows] = useState<ProfitLossRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState<{date_from: Dayjs | null; date_to: Dayjs | null}>({
    date_from: dayjs().startOf("month"),
    date_to: dayjs().endOf("month"),
  });

  const loadProfitLoss = async (event?: any) => {
    event?.preventDefault?.();

    setIsLoading(true);
    try {
      const [result] = await db.query(
        `
          SELECT
                 account,
                 account.code,
                 account.name,
                 account.group,
                 math::sum(debit) as total_debit,
                 math::sum(credit) as total_credit
          FROM ${Tables.account_journal_lines}
          WHERE ${POSTED_ENTRY_FILTER}
            AND entry.date >= <datetime>$date_from
            AND entry.date <= <datetime>$date_to
          GROUP BY account.code, account.name, account.group
          ORDER BY account.code ASC
          FETCH account, account.group
        `,
        {
          date_from: toQueryDateTime(filters.date_from),
          date_to: toQueryDateTime(filters.date_to),
        }
      );
      setRows(result || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfitLoss();
  }, []);

  const {incomeRows, expenseRows, totalIncome, totalExpense, netProfit} = useMemo(() => {
    const plRows = rows.filter((item) => {
      const head = getAccountHeadType(item.account, item.group);
      return head === "income" || head === "expense";
    });
    const income = plRows.filter((item) => getAccountHeadType(item.account, item.group) === "income");
    const expense = plRows.filter((item) => getAccountHeadType(item.account, item.group) === "expense");
    const incomeTotal = income.reduce((sum, item) => sum + (Number(item.total_credit || 0) - Number(item.total_debit || 0)), 0);
    const expenseTotal = expense.reduce((sum, item) => sum + (Number(item.total_debit || 0) - Number(item.total_credit || 0)), 0);

    return {
      incomeRows: income,
      expenseRows: expense,
      totalIncome: incomeTotal,
      totalExpense: expenseTotal,
      netProfit: incomeTotal - expenseTotal,
    };
  }, [rows]);

  return (
    <>
      <form className="grid grid-cols-1 sm:grid-cols-5 gap-4 mb-4" onSubmit={loadProfitLoss}>
        <div className="sm:col-span-2">
          <DateTimePicker
            value={filters.date_from}
            onChange={(value) => setFilters((prev) => ({...prev, date_from: value}))}
          />
        </div>
        <div className="sm:col-span-2">
          <DateTimePicker
            value={filters.date_to}
            onChange={(value) => setFilters((prev) => ({...prev, date_to: value}))}
          />
        </div>
        <div>
          <Button variant="primary" type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? t('actions.loading') : t('actions.load')}
          </Button>
        </div>
      </form>

      {isLoading && <Loader lines={8} lineItems={4}/>}

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card p-0 overflow-hidden">
            <div className="border-b p-3 font-semibold text-success-700">{t('reports.income')}</div>
            <div className="p-3 space-y-2">
              {incomeRows.map((item, index) => (
                <div key={`${item.account?.code || "income"}-${index}`} className="flex justify-between gap-3">
                  <span className="min-w-0 break-words">{item.account?.code} - {item.account?.name}</span>
                  <span className="shrink-0 tabular-nums">{formatMoney(Number(item.total_credit || 0) - Number(item.total_debit || 0))}</span>
                </div>
              ))}
              {incomeRows.length === 0 && <div className="text-muted">{t('reports.noIncome')}</div>}
            </div>
            <div className="border-t p-3 font-semibold flex justify-between">
              <span>{t('reports.totalIncome')}</span>
              <span>{formatMoney(totalIncome)}</span>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="border-b p-3 font-semibold text-danger-700">{t('reports.expense')}</div>
            <div className="p-3 space-y-2">
              {expenseRows.map((item, index) => (
                <div key={`${item.account?.code || "expense"}-${index}`} className="flex justify-between gap-3">
                  <span className="min-w-0 break-words">{item.account?.code} - {item.account?.name}</span>
                  <span className="shrink-0 tabular-nums">{formatMoney(Number(item.total_debit || 0) - Number(item.total_credit || 0))}</span>
                </div>
              ))}
              {expenseRows.length === 0 && <div className="text-muted">{t('reports.noExpense')}</div>}
            </div>
            <div className="border-t p-3 font-semibold flex justify-between">
              <span>{t('reports.totalExpense')}</span>
              <span>{formatMoney(totalExpense)}</span>
            </div>
          </div>

          <div className="card md:col-span-2 bg-primary/10 border border-primary/40 font-semibold flex flex-wrap justify-between gap-2">
            <span>{t('reports.netProfitLoss')}</span>
            <span className={netProfit >= 0 ? "text-success-700" : "text-danger-700"}>
              {formatMoney(netProfit)}
            </span>
          </div>
        </div>
      )}
    </>
  );
};
