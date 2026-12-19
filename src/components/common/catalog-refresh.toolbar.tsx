import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotate } from '@fortawesome/free-solid-svg-icons';
import {
  getCatalogRefreshNudgeState,
  openCatalogRefreshPrompt,
  subscribeCatalogRefreshNudge,
  type CatalogRefreshNudgeState,
} from '@/lib/catalog-refresh-nudge.ts';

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
      <FontAwesomeIcon icon={faRotate} className={nudge.refreshing ? 'animate-spin' : undefined} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
