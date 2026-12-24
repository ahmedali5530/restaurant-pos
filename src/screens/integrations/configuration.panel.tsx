import { useEffect, useMemo, useRef, useState } from 'react';
import { ProviderManifest } from '@/integrations/core/types.ts';
import { useIntegrationConfigurationManager } from '@/integrations/configuration/configuration-manager.ts';
import { DynamicField } from '@/components/integrations/dynamic-field.tsx';
import { ReactSelect } from '@/components/common/input/custom.react.select.tsx';
import { Button } from '@/components/common/input/button.tsx';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useSecurity } from '@/hooks/useSecurity.ts';
import { KraItemOverridesPanel } from '@/integrations/providers/fiscal/kra/item-overrides.panel.tsx';
import { KRA_PROVIDER_ID } from '@/integrations/providers/fiscal/kra/submit.ts';
import { EMAIL_PROVIDER_ID } from '@/integrations/providers/communication/email/provider.ts';
import { SMS_PROVIDER_ID } from '@/integrations/providers/communication/sms/provider.ts';
import { WHATSAPP_PROVIDER_ID } from '@/integrations/providers/communication/whatsapp/provider.ts';
import { ChannelSettingsPanel } from '@/screens/integrations/channel.panel.tsx';
import { PaymentGatewaySettingsPanel } from '@/screens/integrations/payment.panel.tsx';
import { gatewayIdFromProvider } from '@/integrations/providers/payment/provider.ts';
import type { GatewayId } from '@/lib/payment/gateway-catalog.ts';

type SelectOption = { label: string; value: string };

interface ConfigurationPanelProps {
  providers: ProviderManifest[];
  selectedProviderId: string;
  onProviderChange: (providerId: string) => void;
  onConnect?: (providerId: string) => Promise<void>;
  onDisconnect?: (providerId: string) => Promise<void>;
  onInitialSync?: (providerId: string) => Promise<void>;
}

export const ConfigurationPanel = ({
  providers,
  selectedProviderId,
  onProviderChange,
  onConnect,
  onDisconnect,
  onInitialSync,
}: ConfigurationPanelProps) => {
  const { t } = useTranslation('integrations');
  const { getConfiguration, saveConfiguration } = useIntegrationConfigurationManager();
  const { protectAction, protectFormSubmit } = useSecurity();
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [kraOverridesRefreshKey, setKraOverridesRefreshKey] = useState(0);
  const oauthAppliedRef = useRef(false);

  const selectedProvider = useMemo(
    () => providers.find((provider) => provider.id === selectedProviderId),
    [providers, selectedProviderId]
  );

  const providerOptions = useMemo<SelectOption[]>(
    () => providers.map((provider) => ({ label: provider.displayName, value: provider.id })),
    [providers]
  );

  const selectedProviderOption = providerOptions.find((option) => option.value === selectedProviderId) ?? null;

  const fields = (selectedProvider?.configurationSchema.sections ?? []).flatMap((section) => section.fields);

  const isOAuth = selectedProvider?.authenticationType === 'oauth';
  const features = selectedProvider?.supportedFeatures ?? [];
  const supportsDeviceInit = features.includes('deviceInit');
  const supportsItemSync = features.includes('itemSync');
  const showDeviceActions = !isOAuth && (supportsDeviceInit || supportsItemSync);
  const isOAuthConnected = Boolean(formValues.tenantId || formValues.realmId);
  const isDeviceInitialized = Boolean(String(formValues.cmcKey ?? '').trim());

  useEffect(() => {
    if (!selectedProviderId) return;
    const load = async () => {
      const values = await getConfiguration(selectedProviderId);
      setFormValues(values);
    };
    void load();
  }, [selectedProviderId]);

  // Auto-save tenantId from OAuth callback redirect URL params
  useEffect(() => {
    if (!selectedProviderId || !isOAuth || oauthAppliedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const tenantId = params.get('tenantId');
    const companyName = params.get('companyName');
    if (!tenantId) return;

    const applyOAuthResult = async () => {
      const current = await getConfiguration(selectedProviderId);
      // Only save if not already connected (avoid overwriting)
      if (current.tenantId === tenantId) return;
      const updated: Record<string, unknown> = { ...current, tenantId };
      if (companyName) updated.companyName = companyName;
      await saveConfiguration(selectedProviderId, updated);
      setFormValues(updated);
      // Clean URL params
      const url = new URL(window.location.href);
      url.searchParams.delete('tenantId');
      url.searchParams.delete('companyName');
      window.history.replaceState(null, '', url.toString());
      toast.success(t('oauth.connected'));
    };

    oauthAppliedRef.current = true;
    void applyOAuthResult();
  }, [selectedProviderId, isOAuth, getConfiguration, saveConfiguration, t]);

  const save = async () => {
    if (!selectedProviderId) return;
    await saveConfiguration(selectedProviderId, formValues);
    toast.success(t('configurationSaved'));
  };

  const reloadConfig = async () => {
    if (!selectedProviderId) return;
    const values = await getConfiguration(selectedProviderId);
    setFormValues(values);
  };

  const handleConnect = () => {
    if (!onConnect || !selectedProviderId) return;
    void protectAction(async () => {
      setConnecting(true);
      try {
        await onConnect(selectedProviderId);
        await reloadConfig();
        toast.success(t('deviceInitialized'));
      } catch (err: any) {
        toast.error(err?.message || t('syncFailed'));
      } finally {
        setConnecting(false);
      }
    }, {
      module: 'integrations.save_configuration',
      description: t('security.connect'),
    });
  };

  const handleDisconnect = () => {
    if (!onDisconnect || !selectedProviderId) return;
    void protectAction(async () => {
      setDisconnecting(true);
      try {
        await onDisconnect(selectedProviderId);
        setFormValues((prev) => ({
          ...prev,
          tenantId: '',
          realmId: '',
          cmcKey: '',
          sdcId: '',
          mrcNo: '',
          dvcId: '',
        }));
        toast.success(isOAuth ? t('oauth.disconnected') : t('deviceReset'));
      } catch (err: any) {
        toast.error(err?.message || 'Disconnect failed');
      } finally {
        setDisconnecting(false);
      }
    }, {
      module: 'integrations.save_configuration',
      description: t('security.disconnect'),
    });
  };

  const handleInitialSync = () => {
    if (!onInitialSync || !selectedProviderId) return;
    void protectAction(async () => {
      setSyncing(true);
      try {
        await onInitialSync(selectedProviderId);
        toast.success(
          supportsItemSync ? t('itemsRegistered') : t('syncComplete', { count: 0 })
        );
        await reloadConfig();
        if (selectedProviderId === KRA_PROVIDER_ID) {
          setKraOverridesRefreshKey((n) => n + 1);
        }
      } catch (err: any) {
        toast.error(err?.message || t('syncFailed'));
      } finally {
        setSyncing(false);
      }
    }, {
      module: 'integrations.save_configuration',
      description: t('security.initialSync'),
    });
  };

  if (!selectedProvider) {
    return <div className="p-5 text-sm text-muted">{t('description')}</div>;
  }

  const providerPicker = (
    <div className="mb-5 max-w-xl">
      <label className="block text-sm font-medium mb-1">{t('provider')}</label>
      <ReactSelect<SelectOption, false>
        options={providerOptions}
        value={selectedProviderOption}
        onChange={(option) => onProviderChange(option?.value ?? '')}
      />
    </div>
  );

  if (selectedProviderId === EMAIL_PROVIDER_ID) {
    return (
      <div className="p-5">
        {providerPicker}
        <ChannelSettingsPanel channel="email" />
      </div>
    );
  }

  if (selectedProviderId === SMS_PROVIDER_ID) {
    return (
      <div className="p-5">
        {providerPicker}
        <ChannelSettingsPanel channel="sms" />
      </div>
    );
  }

  if (selectedProviderId === WHATSAPP_PROVIDER_ID) {
    return (
      <div className="p-5">
        {providerPicker}
        <ChannelSettingsPanel channel="whatsapp" />
      </div>
    );
  }

  const paymentGatewayId = gatewayIdFromProvider(selectedProviderId);
  if (paymentGatewayId) {
    return (
      <div className="p-5">
        {providerPicker}
        <PaymentGatewaySettingsPanel gatewayId={paymentGatewayId as GatewayId} />
      </div>
    );
  }

  return (
    <div className="p-5">
      {isOAuth && (
        <div className="mb-6 p-4 border border-border rounded-lg bg-surface">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">
                {isOAuthConnected
                  ? t('connectedTo', {
                      company: String(
                        formValues.companyName || formValues.tenantId || formValues.realmId || ''
                      ),
                    })
                  : t('notConnected')}
              </p>
              {isOAuthConnected && (
                <p className="text-xs text-muted mt-0.5">{t('connectionRequired')}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isOAuthConnected ? (
                <Button variant="primary" onClick={handleConnect} disabled={connecting}>
                  {connecting ? t('connecting') : t('connect')}
                </Button>
              ) : (
                <>
                  <Button variant="primary" onClick={handleInitialSync} disabled={syncing}>
                    {syncing ? t('syncing') : t('initialSync')}
                  </Button>
                  <Button variant="primary" onClick={handleDisconnect} disabled={disconnecting}>
                    {disconnecting ? t('disconnecting') : t('disconnect')}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showDeviceActions && (
        <div className="mb-6 p-4 border border-border rounded-lg bg-surface">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">
                {isDeviceInitialized ? t('deviceReady') : t('deviceNotInitialized')}
              </p>
              <p className="text-xs text-muted mt-0.5">
                {isDeviceInitialized ? t('deviceReadyHint') : t('deviceInitHint')}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {supportsDeviceInit && (
                <Button variant="primary" onClick={handleConnect} disabled={connecting}>
                  {connecting
                    ? t('initializingDevice')
                    : isDeviceInitialized
                      ? t('reinitializeDevice')
                      : t('initializeDevice')}
                </Button>
              )}
              {supportsItemSync && (
                <Button
                  variant="primary"
                  onClick={handleInitialSync}
                  disabled={syncing || (supportsDeviceInit && !isDeviceInitialized)}
                >
                  {syncing ? t('registeringItems') : t('registerItems')}
                </Button>
              )}
              {supportsDeviceInit && isDeviceInitialized && (
                <Button variant="danger" onClick={handleDisconnect} disabled={disconnecting}>
                  {disconnecting ? t('disconnecting') : t('resetDevice')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedProviderId === KRA_PROVIDER_ID && (
        <KraItemOverridesPanel
          key={kraOverridesRefreshKey}
          tin={String(formValues.tin ?? '')}
          bhfId={String(formValues.bhfId ?? '')}
          enabled
        />
      )}

      <form
        onSubmit={protectFormSubmit(() => {
          void save();
        }, {
          module: 'integrations.save_configuration',
          description: t('security.saveConfiguration'),
        })}
      >
        {providerPicker}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {fields
            .filter((field) => {
              if (!field.dependsOn) return true;
              const current = formValues[field.dependsOn.field];
              return current === field.dependsOn.equals;
            })
            .map((field) => (
              <div key={field.key}>
                {field.type !== 'switch' && field.type !== 'checkbox' && (
                  <label className="block text-sm font-medium mb-1">{field.label}</label>
                )}
                <DynamicField
                  field={field}
                  value={formValues[field.key]}
                  providerId={selectedProviderId}
                  onChange={(next) => {
                    setFormValues((previous) => ({ ...previous, [field.key]: next }));
                  }}
                />
                {field.helpText && <p className="text-xs text-muted mt-1">{field.helpText}</p>}
              </div>
            ))}
        </div>

        <Button type="submit" variant="primary">
          {t('saveConfiguration')}
        </Button>
      </form>
    </div>
  );
};
