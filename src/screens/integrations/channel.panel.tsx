import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Input } from "@/components/common/input/input.tsx";
import { Switch } from "@/components/common/input/switch.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { Textarea } from "@/components/common/input/textarea.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import {
  fetchChannelConfig,
  fetchWhatsappConversationMessages,
  fetchWhatsappConversations,
  fetchWhatsappWebQr,
  fetchWhatsappWebSession,
  logoutWhatsappWebSession,
  saveChannelConfig,
  sendChannelTest,
  startWhatsappWebSession,
  whatsappWebhookUrl,
  type ChannelName,
  type ChannelPublicConfig,
  type WhatsappConversation,
  type WhatsappMessage,
  type WhatsappWebSession,
} from "@/lib/notifications/channel.client.ts";
import { ReactQrCode } from "@/lib/react-qr-code.tsx";
import { useSecurity } from "@/hooks/useSecurity.ts";

type Option = { label: string; value: string };

const EMAIL_PRESETS: Record<string, { host: string; port: string; secure: boolean }> = {
  gmail: { host: "smtp.gmail.com", port: "587", secure: true },
  outlook: { host: "smtp.office365.com", port: "587", secure: true },
};

export const ChannelSettingsPanel = ({ channel }: { channel: ChannelName }) => {
  const { t } = useTranslation("integrations");
  const { protectAction } = useSecurity();
  const [config, setConfig] = useState<ChannelPublicConfig | null>(null);
  const [provider, setProvider] = useState(channel === "email" ? "smtp" : "twilio");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("587");
  const [secure, setSecure] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [from, setFrom] = useState("");
  const [accountSid, setAccountSid] = useState("");
  const [authToken, setAuthToken] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [url, setUrl] = useState("");
  const [method, setMethod] = useState("POST");
  const [authHeader, setAuthHeader] = useState("Authorization");
  const [extraHeaders, setExtraHeaders] = useState("");
  const [bodyTemplate, setBodyTemplate] = useState('{"to":"{{to}}","body":"{{body}}","from":"{{from}}"}');
  const [testTo, setTestTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pairing, setPairing] = useState(false);
  const [session, setSession] = useState<WhatsappWebSession | null>(null);
  const [qr, setQr] = useState("");
  const [inboundEnabled, setInboundEnabled] = useState(false);
  const [greetingText, setGreetingText] = useState("");
  const [hoursText, setHoursText] = useState("");
  const [helpText, setHelpText] = useState("");
  const [conversations, setConversations] = useState<WhatsappConversation[]>([]);
  const [conversationsLoaded, setConversationsLoaded] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [thread, setThread] = useState<WhatsappMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const providerOptions = useMemo<Option[]>(() => {
    if (channel === "email") {
      return [
        { label: t("channel.providers.smtp"), value: "smtp" },
        { label: t("channel.providers.gmail"), value: "gmail" },
        { label: t("channel.providers.outlook"), value: "outlook" },
      ];
    }
    if (channel === "sms") {
      return [
        { label: t("channel.providers.twilio"), value: "twilio" },
        { label: t("channel.providers.vonage"), value: "vonage" },
        { label: t("channel.providers.messagebird"), value: "messagebird" },
        { label: t("channel.providers.android"), value: "android" },
        { label: t("channel.providers.custom"), value: "custom" },
      ];
    }
    return [
      { label: t("channel.providers.twilio"), value: "twilio" },
      { label: t("channel.providers.meta"), value: "meta" },
      { label: t("channel.providers.web"), value: "web" },
      { label: t("channel.providers.custom"), value: "custom" },
    ];
  }, [channel, t]);

  const applyConfig = (next: ChannelPublicConfig) => {
    setConfig(next);
    setProvider(next.provider || (channel === "email" ? "smtp" : "twilio"));
    setHost(String(next.host || ""));
    setPort(String(next.port || 587));
    setSecure(Boolean(next.secure));
    setUsername(String(next.username || ""));
    setFrom(String(next.from || ""));
    setAccountSid(String(next.accountSid || ""));
    setApiKey(String(next.apiKey || ""));
    setPhoneNumberId(String(next.phoneNumberId || ""));
    setWabaId(String(next.wabaId || ""));
    setUrl(String(next.url || ""));
    setMethod(String(next.method || "POST"));
    setAuthHeader(String(next.authHeader || "Authorization"));
    setExtraHeaders(String(next.extraHeaders || ""));
    setBodyTemplate(String(next.bodyTemplate || '{"to":"{{to}}","body":"{{body}}","from":"{{from}}"}'));
    setPassword("");
    setAuthToken("");
    setApiSecret("");
    setAccessKey("");
    setAccessToken("");
    setInboundEnabled(Boolean(next.inboundEnabled));
    setGreetingText(String(next.greetingText || ""));
    setHoursText(String(next.hoursText || ""));
    setHelpText(String(next.helpText || ""));
  };

  useEffect(() => {
    void fetchChannelConfig(channel).then(applyConfig).catch((error) => {
      toast.error(error instanceof Error ? error.message : String(error));
    });
  }, [channel]);

  useEffect(() => {
    if (channel !== "whatsapp" || provider !== "web" || !config?.configured) {
      setSession(null);
      setQr("");
      return;
    }
    let cancelled = false;
    const refresh = async () => {
      try {
        const next = await fetchWhatsappWebSession();
        if (cancelled) return;
        setSession(next);
        if (next.hasQr || next.status === "qr") {
          try {
            const qrPayload = await fetchWhatsappWebQr();
            if (!cancelled) setQr(String(qrPayload.qr || ""));
          } catch {
            if (!cancelled) setQr("");
          }
        } else if (!cancelled) {
          setQr("");
        }
      } catch (error) {
        if (!cancelled) {
          setSession({
            status: "disconnected",
            lastError: error instanceof Error ? error.message : String(error),
          });
          setQr("");
        }
      }
    };
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [channel, provider, config?.configured]);

  const loadConversations = async () => {
    try {
      const rows = await fetchWhatsappConversations();
      setConversations(rows);
      setConversationsLoaded(true);
      if (selectedConversationId && !rows.some((row) => row.id === selectedConversationId)) {
        setSelectedConversationId("");
        setThread([]);
      }
    } catch (error) {
      setConversationsLoaded(true);
      toast.error(error instanceof Error ? error.message : t("inbound.loadFailed"));
    }
  };

  useEffect(() => {
    if (channel !== "whatsapp") {
      setConversations([]);
      setConversationsLoaded(false);
      setSelectedConversationId("");
      setThread([]);
      return;
    }
    void loadConversations();
  }, [channel]);

  useEffect(() => {
    if (channel !== "whatsapp" || !selectedConversationId) {
      setThread([]);
      return;
    }
    let cancelled = false;
    setLoadingThread(true);
    void fetchWhatsappConversationMessages(selectedConversationId).then((payload) => {
      if (!cancelled) setThread(payload.messages);
    }).catch((error) => {
      if (!cancelled) {
        setThread([]);
        toast.error(error instanceof Error ? error.message : t("inbound.loadFailed"));
      }
    }).finally(() => {
      if (!cancelled) setLoadingThread(false);
    });
    return () => {
      cancelled = true;
    };
  }, [channel, selectedConversationId]);

  const changeProvider = (value: string) => {
    setProvider(value);
    const preset = EMAIL_PRESETS[value];
    if (preset) {
      setHost(preset.host);
      setPort(preset.port);
      setSecure(preset.secure);
    }
  };

  const save = () => {
    void protectAction(async () => {
      setSaving(true);
      try {
        const payload: Record<string, unknown> = { provider, from };
        if (channel === "email") {
          Object.assign(payload, {
            host,
            port: Number(port) || 587,
            secure,
            username,
            password: password.trim() || undefined,
          });
        } else if (provider === "twilio") {
          Object.assign(payload, { accountSid, authToken: authToken.trim() || undefined });
        } else if (provider === "vonage") {
          Object.assign(payload, { apiKey, apiSecret: apiSecret.trim() || undefined });
        } else if (provider === "messagebird") {
          Object.assign(payload, { accessKey: accessKey.trim() || undefined });
        } else if (provider === "android" || provider === "web") {
          Object.assign(payload, {
            url,
            authToken: authToken.trim() || undefined,
          });
        } else if (provider === "meta") {
          Object.assign(payload, {
            phoneNumberId,
            wabaId,
            accessToken: accessToken.trim() || undefined,
          });
        } else {
          Object.assign(payload, {
            url,
            method,
            authHeader,
            extraHeaders: extraHeaders.trim() || undefined,
            bodyTemplate,
            authToken: authToken.trim() || undefined,
          });
        }
        if (channel === "whatsapp") {
          Object.assign(payload, {
            inboundEnabled,
            greetingText,
            hoursText,
            helpText,
          });
        }
        applyConfig(await saveChannelConfig(channel, payload));
        toast.success(t(`channel.${channel}.saved`));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
      } finally {
        setSaving(false);
      }
    }, {
      module: "integrations.save_configuration",
      description: t("security.saveConfiguration"),
    });
  };

  const pair = () => {
    void protectAction(async () => {
      setPairing(true);
      try {
        const next = await startWhatsappWebSession();
        setSession(next);
        toast.success(t("channel.webPairStarted"));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
      } finally {
        setPairing(false);
      }
    }, {
      module: "integrations.save_configuration",
      description: t("channel.webPair"),
    });
  };

  const logout = () => {
    void protectAction(async () => {
      setPairing(true);
      try {
        const next = await logoutWhatsappWebSession();
        setSession(next);
        setQr("");
        toast.success(t("channel.webLoggedOut"));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
      } finally {
        setPairing(false);
      }
    }, {
      module: "integrations.save_configuration",
      description: t("channel.webLogout"),
    });
  };

  const test = () => {
    void protectAction(async () => {
      setTesting(true);
      try {
        await sendChannelTest(channel, testTo.trim());
        toast.success(t(`channel.${channel}.testSent`));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
      } finally {
        setTesting(false);
      }
    }, {
      module: "integrations.save_configuration",
      description: t(`channel.${channel}.test`),
    });
  };

  const selected = providerOptions.find((option) => option.value === provider) ?? providerOptions[0];
  const secretKeep = (kept: boolean | undefined, keepKey: string, emptyKey: string) => (
    kept ? t(keepKey) : t(emptyKey)
  );

  const webhookUrl = channel === "whatsapp" ? whatsappWebhookUrl(provider) : "";
  const selectedConversation = conversations.find((row) => row.id === selectedConversationId) || null;

  return (
    <div className={channel === "whatsapp" ? "max-w-3xl" : "max-w-xl"} data-testid={`${channel}-settings`}>
      <h3 className="mb-1 text-base font-semibold">{t(`channel.${channel}.title`)}</h3>
      <p className="mb-4 text-sm text-muted">{t(`channel.${channel}.help`)}</p>
      <div className="mb-3">
        <p className="mb-1 text-sm">{t("channel.provider")}</p>
        <ReactSelect
          value={selected}
          options={providerOptions}
          onChange={(option) => changeProvider(String((option as Option | null)?.value || provider))}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {channel === "email" && (
          <>
            <div>
              <Input label={t("smtp.host")} value={host} onChange={(event) => setHost(event.target.value)}/>
            </div>
            <div>
              <Input label={t("smtp.port")} value={port} onChange={(event) => setPort(event.target.value)}/>
            </div>
            <div>
              <Input label={t("smtp.username")} value={username} onChange={(event) => setUsername(event.target.value)}/>
            </div>
            <div>
              <Input
                type="password"
                label={secretKeep(config?.hasPassword, "smtp.passwordKeep", "smtp.password")}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Input label={t("smtp.from")} value={from} onChange={(event) => setFrom(event.target.value)}/>
            </div>
            <div>
              <Switch checked={secure} onChange={(event) => setSecure(event.target.checked)}>
                {t("smtp.secure")}
              </Switch>
            </div>
          </>
        )}
        {channel !== "email" && provider === "twilio" && (
          <>
            <div>
              <Input label={t("twilio.accountSid")} value={accountSid} onChange={(event) => setAccountSid(event.target.value)}/>
            </div>
            <div>
              <Input
                type="password"
                label={secretKeep(config?.hasAuthToken, "twilio.authTokenKeep", "twilio.authToken")}
                value={authToken}
                onChange={(event) => setAuthToken(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Input label={t("channel.from")} value={from} onChange={(event) => setFrom(event.target.value)}/>
            </div>
          </>
        )}
        {channel === "sms" && provider === "vonage" && (
          <>
            <div>
              <Input label={t("channel.apiKey")} value={apiKey} onChange={(event) => setApiKey(event.target.value)}/>
            </div>
            <div>
              <Input
                type="password"
                label={secretKeep(config?.hasApiSecret, "channel.apiSecretKeep", "channel.apiSecret")}
                value={apiSecret}
                onChange={(event) => setApiSecret(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Input label={t("channel.from")} value={from} onChange={(event) => setFrom(event.target.value)}/>
            </div>
          </>
        )}
        {channel === "sms" && provider === "messagebird" && (
          <>
            <div className="md:col-span-2">
              <Input
                type="password"
                label={secretKeep(config?.hasAccessKey, "channel.accessKeyKeep", "channel.accessKey")}
                value={accessKey}
                onChange={(event) => setAccessKey(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Input label={t("channel.from")} value={from} onChange={(event) => setFrom(event.target.value)}/>
            </div>
          </>
        )}
        {channel === "sms" && provider === "android" && (
          <>
            <div className="md:col-span-2">
              <p className="text-sm text-muted">{t("channel.androidHelp")}</p>
            </div>
            <div className="md:col-span-2">
              <Input
                label={t("channel.gatewayUrl")}
                placeholder="http://192.168.100.20:8080"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Input
                type="password"
                label={secretKeep(config?.hasAuthToken, "channel.androidApiKeyKeep", "channel.androidApiKey")}
                value={authToken}
                onChange={(event) => setAuthToken(event.target.value)}
              />
            </div>
          </>
        )}
        {channel === "whatsapp" && provider === "web" && (
          <>
            <div className="md:col-span-2">
              <p className="text-sm text-muted">{t("channel.webHelp")}</p>
            </div>
            <div className="md:col-span-2">
              <Input
                label={t("channel.gatewayUrl")}
                placeholder="http://whatsapp:3144"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Input
                type="password"
                label={secretKeep(config?.hasAuthToken, "channel.webApiKeyKeep", "channel.webApiKey")}
                value={authToken}
                onChange={(event) => setAuthToken(event.target.value)}
              />
            </div>
          </>
        )}
        {channel === "whatsapp" && provider === "meta" && (
          <>
            <div>
              <Input label={t("channel.phoneNumberId")} value={phoneNumberId} onChange={(event) => setPhoneNumberId(event.target.value)}/>
            </div>
            <div>
              <Input label={t("channel.wabaId")} value={wabaId} onChange={(event) => setWabaId(event.target.value)}/>
            </div>
            <div className="md:col-span-2">
              <Input
                type="password"
                label={secretKeep(config?.hasAccessToken, "channel.accessTokenKeep", "channel.accessToken")}
                value={accessToken}
                onChange={(event) => setAccessToken(event.target.value)}
              />
            </div>
          </>
        )}
        {channel !== "email" && provider === "custom" && (
          <>
            <div className="md:col-span-2">
              <Input label={t("channel.url")} value={url} onChange={(event) => setUrl(event.target.value)}/>
            </div>
            <div>
              <Input label={t("channel.method")} value={method} onChange={(event) => setMethod(event.target.value)}/>
            </div>
            <div>
              <Input label={t("channel.from")} value={from} onChange={(event) => setFrom(event.target.value)}/>
            </div>
            <div>
              <Input label={t("channel.authHeader")} value={authHeader} onChange={(event) => setAuthHeader(event.target.value)}/>
            </div>
            <div>
              <Input
                type="password"
                label={secretKeep(config?.hasAuthToken, "twilio.authTokenKeep", "channel.authToken")}
                value={authToken}
                onChange={(event) => setAuthToken(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Textarea
                label={t("channel.extraHeaders")}
                value={extraHeaders}
                enableKeyboard={false}
                onChange={(event) => setExtraHeaders((event.target as HTMLTextAreaElement).value)}
              />
            </div>
            <div className="md:col-span-2">
              <Textarea
                label={t("channel.bodyTemplate")}
                value={bodyTemplate}
                enableKeyboard={false}
                onChange={(event) => setBodyTemplate((event.target as HTMLTextAreaElement).value)}
              />
            </div>
          </>
        )}
      </div>
      {channel === "whatsapp" && (
        <div className="mt-6 space-y-4" data-testid="whatsapp-inbound">
          <div>
            <h3 className="mb-1 text-base font-semibold">{t("inbound.title")}</h3>
            <p className="text-sm text-muted">{t("inbound.help")}</p>
          </div>
          {provider === "custom" && (
            <p className="rounded-lg border border-warning-300 bg-warning-100 p-3 text-sm text-warning-800" data-testid="whatsapp-inbound-custom">
              {t("inbound.customProvider")}
            </p>
          )}
          <div>
            <Switch checked={inboundEnabled} onChange={(event) => setInboundEnabled(event.target.checked)}>
              {t("inbound.enabled")}
            </Switch>
          </div>
          <div>
            <Textarea
              label={t("inbound.greeting")}
              value={greetingText}
              enableKeyboard={false}
              onChange={(event) => setGreetingText((event.target as HTMLTextAreaElement).value)}
            />
          </div>
          <div>
            <Textarea
              label={t("inbound.hours")}
              value={hoursText}
              enableKeyboard={false}
              onChange={(event) => setHoursText((event.target as HTMLTextAreaElement).value)}
            />
          </div>
          <div>
            <Textarea
              label={t("inbound.helpText")}
              value={helpText}
              enableKeyboard={false}
              onChange={(event) => setHelpText((event.target as HTMLTextAreaElement).value)}
            />
          </div>
          {(provider === "meta" || provider === "twilio") && webhookUrl && (
            <div>
              <Input
                label={t("inbound.webhookUrl")}
                value={webhookUrl}
                readOnly
              />
              <p className="mt-1 text-sm text-muted">
                {t("inbound.webhookHelp", { provider: t(`channel.providers.${provider}`) })}
              </p>
            </div>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" isLoading={saving} onClick={save}>{t(`channel.${channel}.save`)}</Button>
      </div>
      {channel === "whatsapp" && provider === "web" && config?.configured && (
        <div className="mt-4 space-y-3 rounded-lg border border-border p-4">
          <p className="text-sm font-medium">
            {t("channel.webStatus")}: {t(`channel.webStatuses.${session?.status || "disconnected"}`, {
              defaultValue: session?.status || "disconnected",
            })}
            {session?.phone ? ` · ${session.phone}` : ""}
          </p>
          {session?.lastError && (
            <p className="text-sm text-danger">{session.lastError}</p>
          )}
          {qr && (
            <div className="inline-flex flex-col items-start gap-2">
              <ReactQrCode value={qr} size={196} />
              <p className="text-sm text-muted">{t("channel.webQrHint")}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" isLoading={pairing} onClick={pair}>
              {session?.status === "qr" ? t("channel.webRefreshQr") : t("channel.webPair")}
            </Button>
            <Button variant="danger" isLoading={pairing} onClick={logout}>
              {t("channel.webLogout")}
            </Button>
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-[16rem] flex-1">
          <Input label={t(`channel.${channel}.testTo`)} value={testTo} onChange={(event) => setTestTo(event.target.value)}/>
        </div>
        <Button variant="secondary" isLoading={testing} onClick={test}>{t(`channel.${channel}.test`)}</Button>
      </div>
      {channel === "whatsapp" && (
        <div className="mt-6 space-y-4">
          <div className="rounded-lg border border-border p-4" data-testid="whatsapp-conversations">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{t("inbound.conversations")}</p>
                <p className="text-sm text-muted">{t("inbound.conversationsHelp")}</p>
              </div>
              <Button variant="secondary" onClick={() => { void loadConversations(); }}>
                {t("inbound.refresh")}
              </Button>
            </div>
            {!conversationsLoaded ? null : conversations.length === 0 ? (
              <p className="text-sm text-muted" data-testid="whatsapp-conversations-empty">{t("inbound.empty")}</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {conversations.map((row) => {
                    const active = row.id === selectedConversationId;
                    return (
                      <button
                        key={row.id}
                        type="button"
                        data-testid={`whatsapp-conversation-${row.phone}`}
                        className={`w-full rounded-lg border p-3 text-left ${active ? "border-primary-500 bg-primary-100" : "border-border"}`}
                        onClick={() => setSelectedConversationId(row.id)}
                      >
                        <span className="block text-sm font-medium">
                          {row.customer_name || t("inbound.unknownCustomer")}
                        </span>
                        <span className="block text-xs text-muted">{row.phone}</span>
                        {row.last_preview && (
                          <span className="mt-1 block truncate text-sm">{row.last_preview}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="max-h-72 overflow-y-auto rounded-lg border border-border p-3" data-testid="whatsapp-thread">
                  {!selectedConversation ? (
                    <p className="text-sm text-muted">{t("inbound.select")}</p>
                  ) : loadingThread ? (
                    <p className="text-sm text-muted">{selectedConversation.customer_name || selectedConversation.phone}</p>
                  ) : thread.length === 0 ? (
                    <p className="text-sm text-muted">{t("inbound.empty")}</p>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">
                        {selectedConversation.customer_name || selectedConversation.phone}
                      </p>
                      {thread.map((message) => (
                        <div
                          key={message.id}
                          className={`rounded-lg p-2 text-sm ${message.direction === "out" ? "bg-primary-100" : "bg-neutral-100"}`}
                        >
                          <p className="text-xs text-muted">
                            {message.direction === "out" ? t("inbound.outboundMessage") : t("inbound.inboundMessage")}
                          </p>
                          <p>{message.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
