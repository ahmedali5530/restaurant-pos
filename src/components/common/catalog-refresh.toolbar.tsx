import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getCatalogRefreshNudgeState,
  openCatalogRefreshPrompt,
  subscribeCatalogRefreshNudge,
  type CatalogRefreshNudgeState,
} from '@/lib/catalog-refresh-nudge.ts';
import { ArrowClockwiseIcon } from "@phosphor-icons/react";

export function CatalogRefreshToolbar() {
  const { t } = useTranslation(['common']);
  const [nudge, setNudge] = useState<CatalogRefreshNudgeState>(getCatalogRefreshNudgeState());

  useEffect(() => subscribeCatalogRefreshNudge(setNudge), []);

  if (!nudge.pending) return null;

  const label = t('common:catalogRefresh.available');

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      data-testid="toolbar-catalog-refresh"
      onClick={() => openCatalogRefreshPrompt()}
      className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm text-warning-700 hover:bg-warning/10"
    >
      <ArrowClockwiseIcon className={nudge.refreshing ? 'animate-spin' : undefined} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
