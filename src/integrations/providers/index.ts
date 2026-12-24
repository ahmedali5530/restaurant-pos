import { IntegrationProvider } from '@/integrations/core/provider.ts';
import { FbrProvider } from '@/integrations/providers/fiscal/fbr/provider.ts';
import { PraProvider } from '@/integrations/providers/fiscal/pra/provider.ts';
import { KraProvider } from '@/integrations/providers/fiscal/kra/provider.ts';
import { InternalAccountingProvider } from '@/integrations/providers/accounting/internal/provider.ts';
import { InternalInventoryProvider } from '@/integrations/providers/inventory/internal/provider.ts';
import { QuickBooksProvider } from '@/integrations/providers/accounting/quickbooks/provider.ts';
import { EventLoggerProvider } from '@/integrations/providers/logging/provider.ts';
import { createChannelProvider } from '@/integrations/providers/communication/channel-provider.ts';
import { EMAIL_PROVIDER_ID } from '@/integrations/providers/communication/email/provider.ts';
import { SMS_PROVIDER_ID } from '@/integrations/providers/communication/sms/provider.ts';
import { WHATSAPP_PROVIDER_ID } from '@/integrations/providers/communication/whatsapp/provider.ts';
import { GATEWAY_CATALOG } from '@/lib/payment/gateway-catalog.ts';
import {
  createPaymentGatewayProvider,
  paymentProviderId,
} from '@/integrations/providers/payment/provider.ts';

export type ProviderFactory = () => IntegrationProvider;

export const PROVIDER_CATALOG: Record<string, ProviderFactory> = {
  'provider:fbr': () => new FbrProvider(),
  'provider:pra': () => new PraProvider(),
  'provider:kra': () => new KraProvider(),
  'provider:internal-accounting': () => new InternalAccountingProvider(),
  'provider:internal-inventory': () => new InternalInventoryProvider(),
  'provider:quickbooks': () => new QuickBooksProvider(),
  'provider:event-logger': () => new EventLoggerProvider(),
  [EMAIL_PROVIDER_ID]: () => createChannelProvider({
    id: EMAIL_PROVIDER_ID,
    name: 'email',
    displayName: 'Email',
    feature: 'email',
    documentation: 'Sends automation-rule email. Choose SMTP, Gmail, or Outlook. Secrets stay on the API.',
    missingMessage: 'Email host and from address are required',
  }),
  [SMS_PROVIDER_ID]: () => createChannelProvider({
    id: SMS_PROVIDER_ID,
    name: 'sms',
    displayName: 'SMS',
    feature: 'sms',
    documentation: 'Sends automation-rule SMS. Choose Twilio, Vonage, MessageBird, POSR SMS Gateway, or a custom HTTPS provider.',
    missingMessage: 'SMS is not configured',
  }),
  [WHATSAPP_PROVIDER_ID]: () => createChannelProvider({
    id: WHATSAPP_PROVIDER_ID,
    name: 'whatsapp',
    displayName: 'WhatsApp',
    feature: 'whatsapp',
    documentation: 'Sends automation-rule WhatsApp messages. Choose Twilio, Meta Cloud API, POSR WhatsApp Web, or a custom HTTPS provider.',
    missingMessage: 'WhatsApp is not configured',
  }),
  ...Object.fromEntries(
    GATEWAY_CATALOG.map((gateway) => [
      paymentProviderId(gateway.id),
      () => createPaymentGatewayProvider(gateway.id),
    ]),
  ),
};
