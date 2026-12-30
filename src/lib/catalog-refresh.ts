import { refreshDocumentsIdbCache } from '@/lib/documents-cache.ts';
import { clearDishImageCache } from '@/components/menu/dish.tsx';
import { terminalSyncService } from '@/infrastructure/sync/sync-service.ts';
import { refreshCatalogIntoSettings } from '@/providers/pos-store.provider.tsx';
import type { AppSettingsInterface } from '@/store/jotai.ts';
import {
  fetchCatalogRefreshNudge,
  markCatalogRefreshApplied,
  setCatalogRefreshRefreshing,
} from '@/lib/catalog-refresh-nudge.ts';

type CatalogRefreshDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown[][]>;
};

type SetAppSettings = (
  updater: (prev: AppSettingsInterface) => AppSettingsInterface,
) => void;

let refreshInFlight: Promise<void> | null = null;

export async function runLocalCatalogRefresh(options: {
  db: CatalogRefreshDb;
  setAppSettings: SetAppSettings;
  /** Reload cache already re-downloads catalog; skip a second snapshot. */
  skipSnapshot?: boolean;
}): Promise<void> {
  if (refreshInFlight) {
    await refreshInFlight;
    return;
  }

  refreshInFlight = (async () => {
    setCatalogRefreshRefreshing(true);
    try {
      if (!options.skipSnapshot) {
        await terminalSyncService.rehydrateCatalogFromServer();
        await refreshCatalogIntoSettings(options.setAppSettings);
      } else {
        await refreshCatalogIntoSettings(options.setAppSettings);
      }
      try {
        await refreshDocumentsIdbCache(options.db);
        clearDishImageCache();
      } catch (docError) {
        console.warn('Documents cache refresh skipped', docError);
      }

      try {
        const nudge = await fetchCatalogRefreshNudge(options.db);
        markCatalogRefreshApplied(nudge.values.version);
      } catch {
        markCatalogRefreshApplied();
      }
    } finally {
      setCatalogRefreshRefreshing(false);
    }
  })();

  try {
    await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}
