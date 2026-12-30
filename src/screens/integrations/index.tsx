import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useIntegrationManager } from '@/providers/integration.provider.tsx';
import { ProviderManifest } from '@/integrations/core/types.ts';
import { IntegrationHealthSnapshot } from '@/integrations/core/types.ts';
import { IntegrationQueueJob } from '@/integrations/queue/types.ts';
import { ProvidersPanel } from '@/screens/integrations/providers.panel.tsx';
import { ConfigurationPanel } from '@/screens/integrations/configuration.panel.tsx';
import { HealthPanel } from '@/screens/integrations/health.panel.tsx';
import { QueuePanel } from '@/screens/integrations/queue.panel.tsx';
import { useSecurity } from '@/hooks/useSecurity.ts';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { AvailableProviderEntry } from '@/integrations/core/integration-manager.ts';
import { DocumentTitle } from '@/components/common/document-title.tsx';
import { CardPageTitle } from '@/components/common/card.page.title.tsx';
import { filterPagesByBuildModule, firstPageKey } from '@/lib/build-modules.ts';
import { INTEGRATIONS, sectionChildPath } from '@/routes/posr.ts';

const INTEGRATION_TAB_MODULES: Record<string, string> = {
  providers: 'integrations.providers',
  configuration: 'integrations.configuration',
  health: 'integrations.health',
  queue: 'integrations.queue',
};

export const IntegrationsScreen = () => {
  const { t } = useTranslation('integrations');
  const { t: tNav } = useTranslation('navigation');
  const { manager, initialized, providers: availableProviders, setProviderEnabled } = useIntegrationManager();
  const { protectAction } = useSecurity();
  const navigate = useNavigate();
  const {page} = useParams<{page: string}>();

  const [providers, setProviders] = useState<ProviderManifest[]>([]);
  const [providerEntries, setProviderEntries] = useState<AvailableProviderEntry[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [healthRows, setHealthRows] = useState<IntegrationHealthSnapshot[]>([]);
  const [queueRows, setQueueRows] = useState<IntegrationQueueJob[]>([]);

  const pages = useMemo(() => filterPagesByBuildModule({
    providers: { title: t('tabs.providers') },
    configuration: { title: t('tabs.configuration') },
    health: { title: t('tabs.health') },
    queue: { title: t('tabs.queue') },
  }, INTEGRATION_TAB_MODULES), [t]);

  const selectedKey = firstPageKey(pages, page);

  useEffect(() => {
    if (!initialized) return;
    setProviderEntries(availableProviders);
    const manifests = availableProviders.map((entry) => entry.manifest);
    setProviders(manifests);
    if (manifests[0] && !selectedProviderId) {
      setSelectedProviderId(manifests[0].id);
    }
  }, [availableProviders, initialized, selectedProviderId]);

  useEffect(() => {
    if (!initialized) return;
    const loadStatus = async () => {
      const health = await manager.refreshHealth();
      const queue = await manager.getQueueSnapshot();
      setHealthRows(health);
      setQueueRows(queue);
    };
    void loadStatus();
  }, [initialized, manager]);

  useEffect(() => {
    if (!initialized || selectedKey !== 'queue') return;
    let cancelled = false;
    const refreshQueue = async () => {
      const queue = await manager.getQueueSnapshot();
      if (!cancelled) setQueueRows(queue);
    };
    void refreshQueue();
    const timer = setInterval(() => {
      void refreshQueue();
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [initialized, manager, selectedKey]);

  const handleConfigure = (providerId: string) => {
    setSelectedProviderId(providerId);
    navigate(sectionChildPath(INTEGRATIONS, 'configuration'));
  };

  const handleConnect = async (providerId: string) => {
    const provider = manager.getOrCreateProvider(providerId);
    if (!provider?.connect) {
      throw new Error(t('connectNotSupported'));
    }
    await provider.connect();
    toast.success(t('oauth.connected'));
  };

  const handleDisconnect = async (providerId: string) => {
    const provider = manager.getOrCreateProvider(providerId);
    if (!provider?.disconnect) {
      throw new Error(t('disconnectNotSupported'));
    }
    await provider.disconnect();
    toast.success(t('oauth.disconnected'));
  };

  const handleInitialSync = async (providerId: string) => {
    // First-time setup: wire the provider with config/db loaders but skip validation
    // (account mappings don't exist yet — the sync creates them).
    const provider = await manager.prepareAndEnableForSync(providerId);
    if (!provider?.sync) {
      throw new Error('Sync not supported');
    }
    await provider.sync();
    toast.success(t('syncComplete', { count: 0 }));
  };

  const handleToggleProvider = (providerId: string, enabled: boolean) => {
    void protectAction(async () => {
      try {
        await setProviderEnabled(providerId, enabled);
        toast.success(enabled ? t('providerEnabled') : t('providerDisabled'));
        const health = await manager.refreshHealth();
        const queue = await manager.getQueueSnapshot();
        setHealthRows(health);
        setQueueRows(queue);
      } catch (error) {
        const message = error instanceof Error ? error.message : t('enableFailed');
        toast.error(message || t('enableFailed'));
        console.error(error);
      }
    }, {
      module: 'integrations.toggle_provider',
      description: t('security.toggleProvider'),
    });
  };

  return (
    <>
      <DocumentTitle parts={[pages[selectedKey as keyof typeof pages]?.title, tNav('sidebar.integrations')]} />
      <div data-testid="integrations-page">
        <div className="card">
          <CardPageTitle>{pages[selectedKey as keyof typeof pages]?.title}</CardPageTitle>
          {selectedKey === 'providers' && (
            <div data-testid="integrations-panel-providers">
              <ProvidersPanel
                providers={providerEntries}
                onConfigure={handleConfigure}
                onToggleProvider={handleToggleProvider}
              />
            </div>
          )}

          {selectedKey === 'configuration' && (
            <div data-testid="integrations-panel-configuration">
              <ConfigurationPanel
                providers={providers}
                selectedProviderId={selectedProviderId}
                onProviderChange={setSelectedProviderId}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                onInitialSync={handleInitialSync}
              />
            </div>
          )}

          {selectedKey === 'health' && (
            <div data-testid="integrations-panel-health">
              <HealthPanel rows={healthRows} />
            </div>
          )}

          {selectedKey === 'queue' && (
            <div data-testid="integrations-panel-queue">
              <QueuePanel
                rows={queueRows}
                onRefresh={async () => {
                  const queue = await manager.getQueueSnapshot();
                  setQueueRows(queue);
                }}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
};
