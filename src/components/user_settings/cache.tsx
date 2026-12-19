import {useState} from "react";
import {useAtom, useSetAtom} from "jotai";
import {toast} from "sonner";
import {useDB} from "@/api/db/db.ts";
import {appPage, appSettings} from "@/store/jotai.ts";
import {Button} from "@/components/common/input/button.tsx";
import {DeleteConfirm} from "@/components/common/table/delete.confirm.tsx";
import {useTranslation} from 'react-i18next';
import {useDatabase} from "@/hooks/useDatabase.ts";
import {posStore} from "@/infrastructure/pos-store/pos-store.ts";
import {terminalSyncService} from "@/infrastructure/sync/sync-service.ts";
import {runLocalCatalogRefresh} from "@/lib/catalog-refresh.ts";
import {
  bumpCatalogRefreshNudge,
  markCatalogRefreshInitiator,
} from "@/lib/catalog-refresh-nudge.ts";

export const CacheSettings = () => {
  const db = useDB();
  const setSettings = useSetAtom(appSettings);
  const [page] = useAtom(appPage);
  const [busy, setBusy] = useState<'catalog' | 'all' | 'full' | null>(null);
  const [catalogConfirmOpen, setCatalogConfirmOpen] = useState(false);
  const [allConfirmOpen, setAllConfirmOpen] = useState(false);
  const [fullConfirmOpen, setFullConfirmOpen] = useState(false);
  const [fullConfirmMessage, setFullConfirmMessage] = useState('');
  const { t } = useTranslation('settings');
  const { isEffectivelyConnected } = useDatabase();

  const canAct = isEffectivelyConnected && busy === null;

  const requestedBy = () => {
    const user = page.user;
    if (!user) return null;
    return [user.first_name, user.last_name].filter(Boolean).join(' ')
      || user.login
      || String(user.id);
  };

  const requestCatalogRefresh = () => {
    if (!isEffectivelyConnected) {
      toast.error(t('cache.offline'));
      return;
    }
    setCatalogConfirmOpen(true);
  };

  const requestAllCatalogRefresh = () => {
    if (!isEffectivelyConnected) {
      toast.error(t('cache.offline'));
      return;
    }
    setAllConfirmOpen(true);
  };

  const requestFullReload = async () => {
    if (!isEffectivelyConnected) {
      toast.error(t('cache.offline'));
      return;
    }

    try {
      const pending = await posStore.getPendingOutbox();
      const pendingCount = pending.length;
      setFullConfirmMessage(
        pendingCount > 0
          ? t('cache.confirmWithPending', { count: pendingCount })
          : t('cache.confirm'),
      );
      setFullConfirmOpen(true);
    } catch (error) {
      console.error("Failed to check pending outbox:", error);
      setFullConfirmMessage(t('cache.confirm'));
      setFullConfirmOpen(true);
    }
  };

  const catalogErrorToast = (error: unknown) => {
    const code = (error as Error & { code?: string })?.code
      ?? ((error as Error)?.message === 'OFFLINE' ? 'OFFLINE' : undefined);
    toast.error(code === 'OFFLINE' ? t('cache.offline') : t('cache.catalogReloadFailed'));
  };

  const refreshCatalog = async () => {
    if (!isEffectivelyConnected) {
      toast.error(t('cache.offline'));
      return;
    }

    try {
      setBusy('catalog');
      await runLocalCatalogRefresh({ db, setAppSettings: setSettings });
      toast.success(t('cache.catalogReloaded'));
    } catch (error) {
      console.error("Failed to refresh catalog:", error);
      catalogErrorToast(error);
    } finally {
      setBusy(null);
    }
  };

  const refreshCatalogAllTerminals = async () => {
    if (!isEffectivelyConnected) {
      toast.error(t('cache.offline'));
      return;
    }

    try {
      setBusy('all');
      const next = await bumpCatalogRefreshNudge(db, requestedBy());
      markCatalogRefreshInitiator(next.version);
      await runLocalCatalogRefresh({ db, setAppSettings: setSettings });
      markCatalogRefreshInitiator(next.version);
      toast.success(t('cache.catalogAllNotified'));
    } catch (error) {
      console.error("Failed to refresh catalog on all terminals:", error);
      catalogErrorToast(error);
    } finally {
      setBusy(null);
    }
  };

  const reloadCache = async () => {
    if (!isEffectivelyConnected) {
      toast.error(t('cache.offline'));
      return;
    }

    try {
      setBusy('full');
      await terminalSyncService.rehydrateFromServer();
      await runLocalCatalogRefresh({
        db,
        setAppSettings: setSettings,
        skipSnapshot: true,
      });
      toast.success(t('cache.reloaded'));
    } catch (error) {
      console.error("Failed to reload cache:", error);
      const code = (error as Error & { code?: string })?.code
        ?? ((error as Error)?.message === 'OFFLINE' ? 'OFFLINE' : undefined);
      toast.error(code === 'OFFLINE' ? t('cache.offline') : t('cache.reloadFailed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="shadow p-5 rounded-xl bg-surface-elevated" data-testid="settings-card-cache">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold mb-1">{t('cache.title')}</h2>
          <p className="text-sm text-muted">{t('cache.description')}</p>
          <div className="flex flex-shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap mt-5">
            <Button
              variant="primary"
              size="lg"
              filled
              onClick={requestCatalogRefresh}
              isLoading={busy === 'catalog'}
              disabled={!canAct}
              data-testid="cache-refresh-catalog"
            >
              {t('cache.refreshCatalog')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              filled
              onClick={requestAllCatalogRefresh}
              isLoading={busy === 'all'}
              disabled={!canAct}
              data-testid="cache-refresh-catalog-all"
            >
              {t('cache.refreshCatalogAll')}
            </Button>
            <Button
              variant="danger"
              size="lg"
              filled
              onClick={() => void requestFullReload()}
              isLoading={busy === 'full'}
              disabled={!canAct}
              data-testid="cache-reload-full"
            >
              {t('cache.reload')}
            </Button>
          </div>
          {!isEffectivelyConnected && (
            <p className="text-sm text-warning-700 mt-2" data-testid="cache-offline-hint">
              {t('cache.offlineHint')}
            </p>
          )}
        </div>
      </div>

      <DeleteConfirm
        open={catalogConfirmOpen}
        onOpenChange={setCatalogConfirmOpen}
        title={t('cache.refreshCatalog')}
        message={t('cache.confirmCatalog')}
        onConfirm={refreshCatalog}
      />

      <DeleteConfirm
        open={allConfirmOpen}
        onOpenChange={setAllConfirmOpen}
        title={t('cache.refreshCatalogAll')}
        message={t('cache.confirmCatalogAll')}
        onConfirm={refreshCatalogAllTerminals}
      />

      <DeleteConfirm
        open={fullConfirmOpen}
        onOpenChange={setFullConfirmOpen}
        title={t('cache.reload')}
        message={fullConfirmMessage}
        onConfirm={reloadCache}
      />
    </div>
  );
};
