import { IntegrationProvider } from '@/integrations/core/provider.ts';
import {
  IntegrationExecutionRequest,
  IntegrationExecutionResponse,
  IntegrationHealthSnapshot,
  ProviderCapability,
  ProviderConfigurationSchema,
  ProviderManifest,
} from '@/integrations/core/types.ts';
import { nowSurrealDateTime, toJsDate } from '@/lib/datetime.ts';
import { fetchChannelConfig, type ChannelName } from '@/lib/notifications/channel.client.ts';

const schema: ProviderConfigurationSchema = { sections: [] };

export function createChannelProvider(options: {
  id: string;
  name: string;
  displayName: string;
  feature: ChannelName;
  documentation: string;
  missingMessage: string;
}): IntegrationProvider {
  const manifest: ProviderManifest = {
    id: options.id,
    name: options.name,
    displayName: options.displayName,
    category: 'communication',
    version: '1.0.0',
    providerVersion: '1.0.0',
    minimumFrameworkVersion: '1.0.0',
    supportedFeatures: [options.feature],
    supportedEvents: [],
    offlineSupport: false,
    requiresInternet: true,
    requiresAuthentication: true,
    authenticationType: 'none',
    supportsQueue: false,
    supportsRetry: false,
    supportsWebhooks: false,
    supportsCertificates: false,
    supportsBackgroundJobs: false,
    configurationSchema: schema,
    documentation: options.documentation,
  };

  return {
    async initialize() {},
    async shutdown() {},
    getManifest() { return manifest; },
    getConfigurationSchema() { return schema; },
    getCapabilities() { return ['configuration', 'health']; },
    supports(capability: ProviderCapability) {
      return capability === 'configuration' || capability === 'health';
    },
    async validate() {
      try {
        const config = await fetchChannelConfig(options.feature);
        if (!config.configured) {
          return { valid: false, errors: [options.missingMessage] };
        }
        return { valid: true };
      } catch (error) {
        return { valid: false, errors: [error instanceof Error ? error.message : String(error)] };
      }
    },
    async healthCheck(): Promise<IntegrationHealthSnapshot> {
      let configured = false;
      try {
        configured = (await fetchChannelConfig(options.feature)).configured;
      } catch {
        configured = false;
      }
      return {
        providerId: manifest.id,
        status: configured ? 'connected' : 'disconnected',
        authenticationStatus: configured ? 'valid' : 'unknown',
        averageResponseTimeMs: 5,
        pendingJobs: 0,
        failedJobs: 0,
        lastSynchronization: toJsDate(nowSurrealDateTime()).toISOString(),
        version: manifest.providerVersion,
        updatedAt: toJsDate(nowSurrealDateTime()).toISOString(),
      };
    },
    async execute(_request: IntegrationExecutionRequest): Promise<IntegrationExecutionResponse> {
      return { success: true, status: 'completed', providerId: manifest.id };
    },
  };
}
