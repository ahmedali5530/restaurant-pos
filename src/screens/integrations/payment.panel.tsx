import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Input } from "@/components/common/input/input.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { getGatewayDescriptor, type GatewayId } from "@/lib/payment/gateway-catalog.ts";
import {
  fetchPaymentGateway,
  savePaymentGateway,
  type PaymentGatewayPublicConfig,
} from "@/lib/payment.service.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";

type Option = { label: string; value: string };

export const PaymentGatewaySettingsPanel = ({ gatewayId }: { gatewayId: GatewayId }) => {
  const { t } = useTranslation("integrations");
  const { protectAction } = useSecurity();
  const descriptor = getGatewayDescriptor(gatewayId);
  const [config, setConfig] = useState<PaymentGatewayPublicConfig | null>(null);
  const [mode, setMode] = useState<Option | null>({ label: t("payment.sandbox"), value: "sandbox" });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const modeOptions = useMemo<Option[]>(() => ([
    { label: t("payment.sandbox"), value: "sandbox" },
    { label: t("payment.live"), value: "live" },
  ]), [t]);

  const applyConfig = (next: PaymentGatewayPublicConfig) => {
    setConfig(next);
    setMode({
      label: next.mode === "live" ? t("payment.live") : t("payment.sandbox"),
      value: next.mode === "live" ? "live" : "sandbox",
    });
    const nextFields: Record<string, string> = {};
    for (const field of descriptor?.fields ?? []) {
      nextFields[field.configKey] = field.type === "password"
        ? ""
        : String(next.publicConfig?.[field.configKey] || "");
    }
    setFields(nextFields);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const next = await fetchPaymentGateway(gatewayId);
        if (!cancelled) applyConfig(next);
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : t("payment.loadFailed"));
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatewayId]);

  const save = () => {
    void protectAction(async () => {
      setSaving(true);
      try {
        const gatewayConfig: Record<string, string> = {};
        for (const field of descriptor?.fields ?? []) {
          gatewayConfig[field.configKey] = fields[field.configKey] ?? "";
        }
        const next = await savePaymentGateway(gatewayId, {
          mode: mode?.value === "live" ? "live" : "sandbox",
          gatewayConfig,
        });
        applyConfig(next);
        toast.success(t("payment.saved", { name: descriptor?.label || gatewayId }));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t("payment.saveFailed"));
      } finally {
        setSaving(false);
      }
    }, {
      module: "integrations.save_configuration",
      description: t("security.saveConfiguration"),
    });
  };

  if (!descriptor) {
    return <div className="text-sm text-muted">{t("payment.unknown")}</div>;
  }

  return (
    <div>
      <h3 className="font-medium mb-2">{t("payment.title", { name: descriptor.label })}</h3>
      <p className="text-sm text-muted mb-4">
        {t(`payment.help.${gatewayId}`, { defaultValue: descriptor.helpText || t("payment.helpDefault") })}
      </p>
      {config?.hasCredentials && (
        <div className="mb-3 p-2 bg-warning/10 border border-warning/40 rounded text-sm">
          {t("payment.credentialsHint")}
        </div>
      )}
      {descriptor.supportsModes && (
        <div className="mb-3 max-w-xl">
          <label className="block text-sm font-medium mb-1">{t("payment.mode")}</label>
          <ReactSelect<Option, false>
            value={mode}
            onChange={(option) => setMode(option)}
            options={modeOptions}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {descriptor.fields.map((field) => {
          const secretStored = Boolean(config?.hasSecrets?.[field.configKey]);
          return (
            <div key={field.configKey}>
              <Input
                label={t(`payment.fields.${gatewayId}.${field.configKey}`, { defaultValue: field.label })}
                type={field.type === "password" ? "password" : "text"}
                value={fields[field.configKey] ?? ""}
                placeholder={
                  secretStored
                    ? t("payment.secretKeep")
                    : (field.placeholder || "")
                }
                enableKeyboard={false}
                onChange={(event) => {
                  const value = event.target.value;
                  setFields((prev) => ({ ...prev, [field.configKey]: value }));
                }}
              />
            </div>
          );
        })}
      </div>
      <Button type="button" variant="primary" disabled={saving} onClick={save}>
        {saving ? t("payment.saving") : t("payment.save")}
      </Button>
    </div>
  );
};
