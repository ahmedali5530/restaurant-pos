import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useDB } from '@/api/db/db.ts';
import { useDatabase } from '@/hooks/useDatabase.ts';
import { getSessionToken, isGatewayAuthEnabled } from '@/lib/session.ts';
import { IntegrationManager } from '@/integrations/core/integration-manager.ts';
import { ProviderRegistry } from '@/integrations/registry/provider-registry.ts';
import { IntegrationEventBus } from '@/integrations/events/event-bus.ts';
import {
  publishApplicationShutdown,
  publishApplicationStarted,
  setIntegrationEventManager,
} from '@/integrations/events/index.ts';
import { IndexedDbQueueStore } from '@/integrations/storage/indexeddb-queue-store.ts';
import { IntegrationQueueEngine } from '@/integrations/queue/queue-engine.ts';
import { SchedulerEngine } from '@/integrations/scheduler/scheduler-engine.ts';
import { HealthMonitor } from '@/integrations/health/health-monitor.ts';
import { IntegrationAuditLogger } from '@/integrations/audit/audit-logger.ts';
import { BundledProviderDiscovery } from '@/integrations/registry/discovery.ts';
import { useIntegrationRepositories } from '@/integrations/storage/integration-repositories.ts';
import { AvailableProviderEntry } from '@/integrations/core/integration-manager.ts';
import { getIntegrationProviderConfig, saveIntegrationProviderConfig } from '@/integrations/configuration/configuration-store.ts';

interface IntegrationContextValue {
  manager: IntegrationManager;
  initialized: boolean;
  providers: AvailableProviderEntry[];
  refreshProviderStates: () => Promise<void>;
  setProviderEnabled: (providerId: string, enabled: boolean) => Promise<void>;
}

const FRAMEWORK_VERSION = '1.0.0';
const SESSION_EVENT = 'posr-session';

const IntegrationContext = createContext<IntegrationContextValue | null>(null);

function isSessionReadyForIntegrations() {
  if (!isGatewayAuthEnabled()) {
    return true;
  }
  return Boolean(getSessionToken());
}

export const IntegrationProvider = ({ children }: PropsWithChildren) => {
  const [initialized, setInitialized] = useState(false);
  const [providers, setProviders] = useState<AvailableProviderEntry[]>([]);
  const [sessionReady, setSessionReady] = useState(isSessionReadyForIntegrations);
  const repositories = useIntegrationRepositories();
  const { isConnected } = useDatabase();
  const db = useDB();
  const dbRef = useRef(db);
  dbRef.current = db;
  const bootstrappedRef = useRef(false);

  const manager = useMemo(() => {
    const registry = new ProviderRegistry(FRAMEWORK_VERSION);
    const eventBus = new IntegrationEventBus();
    const queueStore = new IndexedDbQueueStore();
    const queueEngine = new IntegrationQueueEngine(queueStore);
    const scheduler = new SchedulerEngine();
    const healthMonitor = new HealthMonitor();
    const auditLogger = new IntegrationAuditLogger();

    const next = new IntegrationManager(registry, eventBus, queueEngine, scheduler, healthMonitor, auditLogger);
    next.setConfigLoader((providerId) => getIntegrationProviderConfig(dbRef.current, providerId));
    next.setConfigSaver(async (providerId, values) => {
      await saveIntegrationProviderConfig(dbRef.current, providerId, values);
    });
    next.setDbLoader(() => dbRef.current);
    setIntegrationEventManager(next);
    return next;
  }, []);

  useEffect(() => {
    setIntegrationEventManager(manager);
    return () => {
      setIntegrationEventManager(null);
    };
  }, [manager]);

  useEffect(() => {
    if (!isGatewayAuthEnabled()) {
      setSessionReady(true);
      return;
    }
    const sync = () => setSessionReady(Boolean(getSessionToken()));
    sync();
    window.addEventListener(SESSION_EVENT, sync);
    return () => window.removeEventListener(SESSION_EVENT, sync);
  }, []);

  useEffect(() => {
    let mounted = true;
    let queueTimer: ReturnType<typeof setTimeout> | undefined;

    const refreshProviderStates = async () => {
      let enabledIds: string[] = [];
      try {
        const states = await repositories.getProviderStates();
        enabledIds = states.filter((state) => state.enabled).map((state) => state.provider_id);
      } catch (error) {
        console.warn('Failed loading integration states; using catalog defaults.', error);
      }
      const availableProviders = manager.listAvailableProviders().map((entry) => ({
        ...entry,
        enabled: enabledIds.includes(entry.manifest.id),
      }));
      if (mounted) {
        setProviders(availableProviders);
      }
    };

    const bootstrap = async () => {
      const discovery = new BundledProviderDiscovery();
      const catalog = discovery.discoverCatalog();
      const catalogManifests = catalog.listCatalogManifests();
      if (mounted) {
        setProviders(catalogManifests.map((manifest) => ({ manifest, enabled: false })));
      }

      let enabledProviderIds: string[] = [];
      try {
        await repositories.syncCatalogToDatabase(catalogManifests);
        const states = await repositories.getProviderStates();
        enabledProviderIds = states.filter((state) => state.enabled).map((state) => state.provider_id);
      } catch (error) {
        console.warn('Failed syncing integration states; bootstrapping with all providers disabled.', error);
      }

      await manager.bootstrapFromCatalog(catalog, enabledProviderIds);
      await manager.refreshHealth();
      await publishApplicationStarted(manager);
      await refreshProviderStates();
      if (mounted) {
        setInitialized(true);
        bootstrappedRef.current = true;
      }
    };

    // Catalog-only UI while waiting for a live DB session.
    if (!isConnected || !sessionReady) {
      if (bootstrappedRef.current) {
        bootstrappedRef.current = false;
        setInitialized(false);
        void publishApplicationShutdown(manager).finally(() => {
          void manager.shutdown();
        });
      }
      const discovery = new BundledProviderDiscovery();
      const catalogManifests = discovery.discoverCatalog().listCatalogManifests();
      setProviders(catalogManifests.map((manifest) => ({ manifest, enabled: false })));
      return () => {
        mounted = false;
      };
    }

    void bootstrap().catch((error) => {
      console.error('Integration framework bootstrap failed', error);
      if (mounted) {
        setInitialized(true);
      }
    });

    const IDLE_MS = 15_000;
    const BUSY_MS = 1_200;
    const arm = (delay: number) => {
      if (queueTimer) clearTimeout(queueTimer);
      queueTimer = setTimeout(() => { void tick(); }, delay);
    };
    const tick = async () => {
      if (!mounted) return;
      let job: unknown = null;
      try {
        job = await manager.processQueue();
      } catch (error) {
        console.warn('Integration queue tick failed', error);
      }
      if (!mounted) return;
      arm(job ? BUSY_MS : IDLE_MS);
    };
    const stopWake = manager.onQueueWork(() => arm(BUSY_MS));
    arm(BUSY_MS);

    return () => {
      mounted = false;
      stopWake();
      if (queueTimer) {
        clearTimeout(queueTimer);
      }
      void publishApplicationShutdown(manager).finally(() => {
        void manager.shutdown();
      });
      bootstrappedRef.current = false;
    };
  }, [manager, isConnected, sessionReady]);

  const refreshProviderStates = async () => {
    let enabledIds: string[] = [];
    try {
      const states = await repositories.getProviderStates();
      enabledIds = states.filter((state) => state.enabled).map((state) => state.provider_id);
    } catch (error) {
      console.warn('Failed loading integration states; using in-memory provider state.', error);
    }
    const availableProviders = manager.listAvailableProviders().map((entry) => ({
      ...entry,
      enabled: enabledIds.includes(entry.manifest.id),
    }));
    setProviders(availableProviders);
  };

  const setProviderEnabled = async (providerId: string, enabled: boolean) => {
    if (enabled) {
      await manager.setProviderEnabled(providerId, true);
      await repositories.setProviderEnabled(providerId, true);
    } else {
      await repositories.setProviderEnabled(providerId, false);
      await manager.setProviderEnabled(providerId, false);
    }
    await refreshProviderStates();
    await manager.refreshHealth();
    if (providerId.startsWith('provider:') && [
      'stripe', 'paypal', 'razorpay', 'jazzcash', 'mpesa', 'telebirr', 'nano',
    ].includes(providerId.slice('provider:'.length))) {
      try {
        const { refreshPaymentGatewayStatus } = await import('@/lib/payment.service.ts');
        await refreshPaymentGatewayStatus();
      } catch (error) {
        console.warn('Failed to refresh payment gateway status', error);
      }
    }
  };

  return (
    <IntegrationContext.Provider
      value={{
        manager,
        initialized,
        providers,
        refreshProviderStates,
        setProviderEnabled,
      }}
    >
      {children}
    </IntegrationContext.Provider>
  );
};

export const useIntegrationManager = () => {
  const context = useContext(IntegrationContext);
  if (!context) {
    throw new Error('useIntegrationManager must be used within IntegrationProvider');
  }
  return context;
};
