import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSetAtom } from 'jotai';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from '@/components/common/input/button.tsx';
import { useDB } from '@/api/db/db.ts';
import { useDatabase } from '@/hooks/useDatabase.ts';
import { appSettings } from '@/store/jotai.ts';
import { cn } from '@/lib/utils.ts';
import { runLocalCatalogRefresh } from '@/lib/catalog-refresh.ts';
import {
  deferCatalogRefreshNudge,
  getCatalogRefreshNudgeState,
  subscribeCatalogRefreshNudge,
  type CatalogRefreshNudgeState,
} from '@/lib/catalog-refresh-nudge.ts';

export function CatalogRefreshPrompt() {
  const { t } = useTranslation(['common', 'settings']);
  const db = useDB();
  const { hasSession, isEffectivelyConnected } = useDatabase();
  const setAppSettings = useSetAtom(appSettings);
  const [nudge, setNudge] = useState<CatalogRefreshNudgeState>(getCatalogRefreshNudgeState());

  useEffect(() => subscribeCatalogRefreshNudge(setNudge), []);

  if (!hasSession || !nudge.promptOpen) return null;

  const updateNow = async () => {
    if (!isEffectivelyConnected) {
      toast.error(t('settings:cache.offline'));
      return;
    }
    try {
      await runLocalCatalogRefresh({ db, setAppSettings });
      toast.success(t('settings:cache.catalogReloaded'));
    } catch (error) {
      console.error('Failed to refresh catalog:', error);
      const code = (error as Error & { code?: string })?.code
        ?? ((error as Error)?.message === 'OFFLINE' ? 'OFFLINE' : undefined);
      toast.error(code === 'OFFLINE' ? t('settings:cache.offline') : t('settings:cache.catalogReloadFailed'));
    }
  };

  return (
    <ModalOverlay
      isDismissable={!nudge.refreshing}
      isKeyboardDismissDisabled={nudge.refreshing}
      isOpen={true}
      onOpenChange={(open) => {
        if (!open && !nudge.refreshing) deferCatalogRefreshNudge();
      }}
      className={cn(
        'react-aria-ModalOverlay delete-confirm-overlay !z-[1100] flex items-center justify-center p-4',
      )}
    >
      <Modal
        className={({ isEntering, isExiting }) => cn(
          'w-full max-w-md outline-hidden',
          isEntering && 'animate-in zoom-in-95 ease-out duration-300',
          isExiting && 'animate-out zoom-out-95 ease-in duration-200',
        )}
        isOpen={true}
      >
        <Dialog
          role="alertdialog"
          className="max-w-md max-h-full overflow-hidden rounded-2xl bg-surface-elevated p-6 box-border text-left shadow-xl relative min-w-[350px]"
          data-testid="catalog-refresh-prompt"
        >
          <Heading
            slot="title"
            className="text-2xl font-semibold leading-6 my-0 text-foreground"
          >
            {t('common:catalogRefresh.title')}
          </Heading>
          <p className="mt-3 text-muted">
            {t('common:catalogRefresh.message')}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button
              className="bg-surface dark:bg-neutral-700 text-foreground hover:border-border pressed:bg-neutral-300 dark:pressed:bg-neutral-600"
              onClick={() => deferCatalogRefreshNudge()}
              size="lg"
              disabled={nudge.refreshing}
              data-testid="catalog-refresh-later"
            >
              {t('common:catalogRefresh.later')}
            </Button>
            <Button
              variant="primary"
              filled
              onClick={() => { void updateNow(); }}
              size="lg"
              isLoading={nudge.refreshing}
              disabled={nudge.refreshing}
              data-testid="catalog-refresh-now"
            >
              {t('common:catalogRefresh.now')}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
