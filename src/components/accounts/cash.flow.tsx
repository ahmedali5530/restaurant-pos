import {useEffect, useMemo, useState} from "react";
import dayjs, {type Dayjs} from "dayjs";
import {useTranslation} from "react-i18next";
import {DateTimePicker} from "@/components/common/antd/datetime.picker.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {Loader} from "@/components/common/loader/loader.tsx";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {formatMoney} from "@/components/accounts/account.constants.ts";
import {classifyCashFlowBucket, isCashGroupAccount, toQueryDateTime} from "@/components/accounts/reports.utils.ts";
import {POSTED_ENTRY_FILTER} from "@/api/reports/accounts/shared.ts";

interface CashFlowRow {
  source_module?: string;
  total_debit: number;
  total_credit: number;
}

const resolveCashFlowAccount = (line: any) => {
  if (line?.account && typeof line.account === "object") {
    return line.account;
  }

  if (line?.code || line?.name || line?.group) {
    return {code: line.code, name: line.name, group: line.group};
  }

  return undefined;
};

export const CashFlow = () => {
  const {t} = useTranslation('accounts');
  const db = useDB();
  const [rows, setRows] = useState<CashFlowRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filters, setFilters] = useState<{date_from: Dayjs | null; date_to: Dayjs | null}>({
    date_from: dayjs().startOf("month"),
    date_to: dayjs().endOf("month"),
  });

  const loadCashFlow = async (event?: any) => {
    event?.preventDefault?.();

    setIsLoading(true);
    try {
      const [lineRows] = await db.query(
        `
          SELECT
            account,
            entry.source_module as source_module,
            debit,
            credit
          FROM ${Tables.account_journal_lines}
          WHERE ${POSTED_ENTRY_FILTER}
            AND entry.date >= <datetime>$date_from
            AND entry.date <= <datetime>$date_to
          FETCH account, account.group, entry
        `,
        {
          date_from: toQueryDateTime(filters.date_from),
          date_to: toQueryDateTime(filters.date_to),
        }
      );

      const grouped: Record<string, CashFlowRow> = {};
      (lineRows || []).forEach((line: any) => {
        if (!isCashGroupAccount(resolveCashFlowAccount(line))) {
          return;
        }
        const key = line.entry?.source_module || line.source_module || "unclassified";
        if (!grouped[key]) {
          grouped[key] = {source_module: key, total_debit: 0, total_credit: 0};
        }
        grouped[key].total_debit += Number(line.debit || 0);
        grouped[key].total_credit += Number(line.credit || 0);
      });

      setRows(Object.values(grouped));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCashFlow();
  }, []);

  const buckets = useMemo(() => {
    const grouped = {
      operating: 0,
      investing: 0,
      financing: 0,
    };

    rows.forEach((row) => {
      const net = Number(row.total_debit || 0) - Number(row.total_credit || 0);
      const bucket = classifyCashFlowBucket(row.source_module);
      grouped[bucket] += net;
    });

    return grouped;
  }, [rows]);

  const netCashFlow = buckets.operating + buckets.investing + buckets.financing;

  return (
    <>
      <form className="grid grid-cols-1 sm:grid-cols-5 gap-4 mb-4" onSubmit={loadCashFlow}>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-0 overflow-hidden">
            <div className="border-b p-3 font-semibold">{t('reports.cashFlowBySource')}</div>
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                <tr>
                  <th>{t('reports.sourceModule')}</th>
                  <th>{t('reports.bucket')}</th>
                  <th className="text-right">{t('reports.netCash')}</th>
                </tr>
                </thead>
                <tbody>
                {rows.map((row, index) => {
                  const net = Number(row.total_debit || 0) - Number(row.total_credit || 0);
                  return (
                    <tr key={`${row.source_module || "source"}-${index}`}>
                      <td>{row.source_module === "unclassified" || !row.source_module
                        ? t('reports.unclassified')
                        : row.source_module}</td>
                      <td>{t(`reports.${classifyCashFlowBucket(row.source_module)}`)}</td>
                      <td className="text-right">{formatMoney(net)}</td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={3} className="text-center text-muted">{t('reports.noCashFlow')}</td>
                  </tr>
                )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="border-b p-3 font-semibold">{t('reports.cashFlowSummary')}</div>
            <div className="p-3 space-y-3">
              <div className="flex justify-between gap-3">
                <span>{t('reports.operating')}</span>
                <span className="shrink-0 tabular-nums">{formatMoney(buckets.operating)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>{t('reports.investing')}</span>
                <span className="shrink-0 tabular-nums">{formatMoney(buckets.investing)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>{t('reports.financing')}</span>
                <span className="shrink-0 tabular-nums">{formatMoney(buckets.financing)}</span>
              </div>
              <div className="border-t pt-3 font-semibold flex justify-between gap-3">
                <span>{t('reports.netCashMovement')}</span>
                <span className="shrink-0 tabular-nums">{formatMoney(netCashFlow)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
