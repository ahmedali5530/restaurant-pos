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
import { fetchPaymentGateway } from '@/lib/payment.service.ts';
import { GATEWAY_CATALOG, type GatewayId } from '@/lib/payment/gateway-catalog.ts';

const schema: ProviderConfigurationSchema = { sections: [] };

export function paymentProviderId(gatewayId: string): string {
  return `provider:${String(gatewayId || '').trim().toLowerCase()}`;
}

export function gatewayIdFromProvider(providerId: string): string | null {
  const text = String(providerId || '');
  if (!text.startsWith('provider:')) return null;
  const gatewayId = text.slice('provider:'.length);
  return GATEWAY_CATALOG.some((gateway) => gateway.id === gatewayId) ? gatewayId : null;
}

export function isPaymentProviderId(providerId: string): boolean {
  return gatewayIdFromProvider(providerId) != null;
}

export const PAYMENT_PROVIDER_IDS = GATEWAY_CATALOG.map((gateway) => paymentProviderId(gateway.id));

export function createPaymentGatewayProvider(gatewayId: GatewayId): IntegrationProvider {
  const descriptor = GATEWAY_CATALOG.find((gateway) => gateway.id === gatewayId);
  const manifest: ProviderManifest = {
    id: paymentProviderId(gatewayId),
    name: gatewayId,
    displayName: descriptor?.label || gatewayId,
    category: 'payment',
    version: '1.0.0',
    providerVersion: '1.0.0',
    minimumFrameworkVersion: '1.0.0',
    supportedFeatures: [gatewayId],
    supportedEvents: [],
    offlineSupport: false,
    requiresInternet: true,
    requiresAuthentication: true,
    authenticationType: 'none',
    supportsQueue: false,
    supportsRetry: false,
    supportsWebhooks: true,
    supportsCertificates: false,
    supportsBackgroundJobs: false,
    configurationSchema: schema,
    documentation: descriptor?.helpText || `${descriptor?.label || gatewayId} remote payments. Secrets stay on the payment server.`,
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
        const config = await fetchPaymentGateway(gatewayId);
        if (!config.configured) {
          return { valid: false, errors: [`${manifest.displayName} is not configured`] };
        }
        return { valid: true };
      } catch (error) {
        return { valid: false, errors: [error instanceof Error ? error.message : String(error)] };
      }
    },
    async healthCheck(): Promise<IntegrationHealthSnapshot> {
      let configured = false;
      try {
        configured = (await fetchPaymentGateway(gatewayId)).configured;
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
