import { Modal } from "@/components/common/react-aria/modal.tsx";
import { InputField, TimeField } from "@/components/common/form/rhf-fields.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { Switch } from "@/components/common/input/switch.tsx";
import { Radio } from "@/components/common/input/radio.tsx";
import { Checkbox } from "@/components/common/input/checkbox.tsx";
import { Textarea } from "@/components/common/input/textarea.tsx";
import { Controller, useForm } from "react-hook-form";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { toast } from "sonner";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect, useState } from "react";
import type { AutomationRule } from "@/api/model/user_notification.ts";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { User } from "@/api/model/user.ts";
import { UserRole } from "@/api/model/user.ts";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n.ts";
import { toRecordId } from "@/lib/utils.ts";
import { nowSurrealDateTime } from "@/lib/datetime.ts";
import { recordIdToString } from "@/api/reports/shared/records.ts";
import { useAtom } from "jotai";
import { appPage } from "@/store/jotai.ts";
import { useAllowedModules } from "@/hooks/useAllowedModules.ts";
import { AUTOMATION_WRITE_ACTION, automationPromptNeedsCheck, isAutomationPromptAction, runAutomationPrompt } from "@/lib/notifications/run-prompt.ts";
import {
  resolveRecipientRoleIds,
  resolveRecipientUserIds,
  roleMatchesRecipientToken,
  userDisplayName,
  userMatchesRecipientToken,
} from "@/lib/notifications/rule-recipients.ts";
import type { AssistantDbClient } from "@/lib/ai/assistant-agent.ts";
import { AiMarkdown } from "@/components/reports/ai/ai.markdown.tsx";
import { fetchChannelConfig } from "@/lib/notifications/channel.client.ts";
import { AUTOMATION_EVENT_NAMES } from "@/lib/notifications/automation-events.ts";
import {
  AUTOMATION_LIVE_KINDS,
  DEFAULT_LIVE_THRESHOLD,
  DEFAULT_LIVE_WINDOW_MINUTES,
} from "@/lib/notifications/automation-live.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

type Option = { label: string; value: string };

interface Props {
  open: boolean;
  onClose: () => void;
  data?: AutomationRule;
}

const optionSchema = yup.object({
  label: yup.string(),
  value: yup.string(),
});

const validationSchema = yup.object({
  name: yup.string().required(i18n.t("validation:required")),
  enabled: yup.boolean(),
  trigger_type: yup.string().oneOf(["schedule", "event", "live"]).required(i18n.t("validation:required")),
  schedule_time: yup.string().nullable(),
  schedule_days: yup.array().of(optionSchema),
  event_name: optionSchema.nullable(),
  event_large_discount_only: yup.boolean(),
  live_kind: optionSchema.nullable(),
  live_threshold: yup.mixed().nullable(),
  live_window_minutes: yup.mixed().nullable(),
  action: optionSchema.required(i18n.t("validation:required")),
  channels: yup.array().of(optionSchema).min(1, i18n.t("validation:required")),
  recipient_users: yup.array().of(optionSchema),
  recipient_roles: yup.array().of(optionSchema),
  message: yup.string().nullable(),
  prompt: yup.string().nullable(),
});

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const EVENT_NAMES = [...AUTOMATION_EVENT_NAMES];

const splitValues = (options?: Option[]) => (options ?? []).map((item) => String(item.value)).filter(Boolean);

export const AutomationRuleForm = ({ open, onClose, data }: Props) => {
  const { t, i18n: i18nInstance } = useTranslation(["admin", "common", "validation", "toast"]);
  const db = useDB();
  const [{ user }] = useAtom(appPage);
  const allowedModules = useAllowedModules(user);
  const { protectFormSubmit } = useSecurity();
  const saveModule = data?.id ? "admin.automation_rules.update" : "admin.automation_rules.create";
  const usersHook = useApi<SettingsData<User>>(Tables.users, ["deleted_at = none"], ["first_name asc"], 0, 200, ["user_role"]);
  const rolesHook = useApi<SettingsData<UserRole>>(Tables.user_roles, ["deleted_at = none"], ["name asc"], 0, 100, []);
  const [checkedPrompt, setCheckedPrompt] = useState<string | null>(null);
  const [promptPreview, setPromptPreview] = useState("");
  const [checkingPrompt, setCheckingPrompt] = useState(false);

  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
    resolver: yupResolver(validationSchema) as any,
    defaultValues: {
      name: "",
      enabled: true,
      trigger_type: "schedule",
      schedule_time: "",
      schedule_days: [] as Option[],
      event_name: { label: t("automationRules.events.order_void"), value: "order_void" } as Option,
      event_large_discount_only: false,
      live_kind: { label: t("automationRules.liveKinds.sync_conflicts"), value: "sync_conflicts" } as Option,
      live_threshold: String(DEFAULT_LIVE_THRESHOLD),
      live_window_minutes: String(DEFAULT_LIVE_WINDOW_MINUTES),
      action: { label: t("automationRules.actions.send_sales_snapshot"), value: "send_sales_snapshot" },
      channels: [{ label: t("automationRules.channelOptions.in_app"), value: "in_app" }] as Option[],
      recipient_users: [] as Option[],
      recipient_roles: [] as Option[],
      message: "",
      prompt: "",
    },
  });

  const actionValue = watch("action")?.value;
  const triggerType = watch("trigger_type") || "schedule";
  const eventName = watch("event_name")?.value;
  const promptValue = String(watch("prompt") ?? "");
  const savedPrompt = isAutomationPromptAction(String(data?.action ?? "")) ? String(data?.prompt ?? "").trim() : "";
  const liveKind = watch("live_kind")?.value;
  const promptNeedsCheck = triggerType === "schedule"
    && isAutomationPromptAction(String(actionValue ?? ""))
    && (
      !promptValue.trim()
      || (
        checkedPrompt !== promptValue.trim()
        && automationPromptNeedsCheck({
          action: String(actionValue ?? ""),
          prompt: promptValue,
          existingAction: data?.action,
          existingPrompt: savedPrompt,
        })
      )
    );
  const promptReady = !promptNeedsCheck;

  useEffect(() => {
    if (!open) return;
    setCheckedPrompt(null);
    setPromptPreview("");
    if (!data) {
      reset();
      return;
    }
    reset({
      name: data.name,
      enabled: data.enabled !== false,
      trigger_type: data.trigger_type === "event" || data.trigger_type === "live" ? data.trigger_type : "schedule",
      schedule_time: data.schedule_time ?? "",
      schedule_days: (data.schedule_days ?? []).map((day) => ({
        label: t(`automationRules.days.${day}`, { defaultValue: day }),
        value: day,
      })),
      event_name: {
        label: t(`automationRules.events.${data.event_name || "order_void"}`, { defaultValue: data.event_name || "order_void" }),
        value: data.event_name || "order_void",
      },
      event_large_discount_only: Boolean(data.event_large_discount_only),
      live_kind: {
        label: t(`automationRules.liveKinds.${data.live_kind || "sync_conflicts"}`, { defaultValue: data.live_kind || "sync_conflicts" }),
        value: data.live_kind || "sync_conflicts",
      },
      live_threshold: String(data.live_threshold ?? DEFAULT_LIVE_THRESHOLD),
      live_window_minutes: String(data.live_window_minutes ?? DEFAULT_LIVE_WINDOW_MINUTES),
      action: {
        label: t(`automationRules.actions.${data.action}`, { defaultValue: data.action }),
        value: data.action,
      },
      channels: (data.channels ?? []).map((channel) => ({
        label: t(`automationRules.channelOptions.${channel}`, { defaultValue: channel }),
        value: channel,
      })),
      recipient_users: (data.recipient_users ?? []).map((token) => ({ label: token, value: token })),
      recipient_roles: (data.recipient_roles ?? []).map((token) => ({ label: token, value: token })),
      message: data.message ?? "",
      prompt: data.prompt ?? "",
    });
  }, [open, data, reset, t]);

  useEffect(() => {
    if (!open || !data) return;
    const users = usersHook.data?.data ?? [];
    const roles = rolesHook.data?.data ?? [];
    if (users.length) {
      setValue("recipient_users", (data.recipient_users ?? []).map((token) => {
        const match = users.find((userRow) => userMatchesRecipientToken(token, userRow));
        if (!match) return { label: token, value: token };
        const roleName = match.user_role?.name ? ` · ${match.user_role.name}` : "";
        return {
          label: `${userDisplayName(match)}${roleName}`,
          value: recordIdToString(match.id),
        };
      }));
    }
    if (roles.length) {
      setValue("recipient_roles", (data.recipient_roles ?? []).map((token) => {
        const match = roles.find((role) => roleMatchesRecipientToken(token, role));
        if (!match) return { label: token, value: token };
        return { label: match.name, value: recordIdToString(match.id) };
      }));
    }
  }, [open, data, rolesHook.data, setValue, usersHook.data]);

  useEffect(() => {
    if (checkedPrompt !== null && checkedPrompt !== promptValue.trim()) {
      setCheckedPrompt(null);
      setPromptPreview("");
    }
  }, [checkedPrompt, promptValue]);

  useEffect(() => {
    if (!open || (triggerType !== "event" && triggerType !== "live")) return;
    setValue("action", { label: t("automationRules.actions.send_message"), value: "send_message" });
  }, [open, setValue, t, triggerType]);

  const checkPrompt = async () => {
    const prompt = promptValue.trim();
    if (!prompt) {
      toast.error(t("automationRules.promptRequired"));
      return;
    }
    setCheckingPrompt(true);
    try {
      const preview = await runAutomationPrompt(db as unknown as AssistantDbClient, prompt, {
        allowedModules,
        language: i18nInstance.language,
        t,
        includeWrite: actionValue === AUTOMATION_WRITE_ACTION,
      });
      setCheckedPrompt(prompt);
      setPromptPreview(preview);
      toast.success(t("automationRules.promptCheckPassed"));
    } catch (error) {
      setCheckedPrompt(null);
      setPromptPreview("");
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setCheckingPrompt(false);
    }
  };

  const save = async (values: any) => {
    let recipientUsers: string[] = [];
    let recipientRoles: string[] = [];
    try {
      recipientUsers = await resolveRecipientUserIds(db, splitValues(values.recipient_users));
      recipientRoles = await resolveRecipientRoleIds(db, splitValues(values.recipient_roles));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
      return;
    }
    if (!recipientUsers.length && !recipientRoles.length) {
      toast.error(t("automationRules.recipientsRequired"));
      return;
    }
    const nextTrigger = values.trigger_type === "event" || values.trigger_type === "live"
      ? values.trigger_type
      : "schedule";
    const nextAction = nextTrigger === "schedule" ? values.action?.value : "send_message";
    if (nextTrigger === "schedule" && nextAction === "send_message" && !String(values.message ?? "").trim()) {
      toast.error(t("automationRules.messageRequired"));
      return;
    }
    const selectedChannels = splitValues(values.channels);
    try {
      if (selectedChannels.includes("email") && !(await fetchChannelConfig("email")).configured) {
        toast.error(t("automationRules.smtpRequired"));
        return;
      }
      if (selectedChannels.includes("sms") && !(await fetchChannelConfig("sms")).configured) {
        toast.error(t("automationRules.smsRequired"));
        return;
      }
      if (selectedChannels.includes("whatsapp") && !(await fetchChannelConfig("whatsapp")).configured) {
        toast.error(t("automationRules.whatsappRequired"));
        return;
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
      return;
    }
    if (nextTrigger === "schedule" && !String(values.schedule_time ?? "").trim()) {
      toast.error(t("automationRules.scheduleTimeRequired"));
      return;
    }
    if (nextTrigger === "event" && !EVENT_NAMES.includes(String(values.event_name?.value ?? ""))) {
      toast.error(t("automationRules.eventRequired"));
      return;
    }
    if (nextTrigger === "live" && !AUTOMATION_LIVE_KINDS.includes(values.live_kind?.value)) {
      toast.error(t("automationRules.liveKindRequired"));
      return;
    }
    if (nextTrigger === "schedule" && isAutomationPromptAction(String(nextAction ?? ""))) {
      const prompt = String(values.prompt ?? "").trim();
      if (!prompt) {
        toast.error(t("automationRules.promptRequired"));
        return;
      }
      if (
        checkedPrompt !== prompt
        && automationPromptNeedsCheck({
          action: String(nextAction ?? ""),
          prompt,
          existingAction: data?.action,
          existingPrompt: data?.prompt,
        })
      ) {
        toast.error(t("automationRules.promptCheckRequired"));
        return;
      }
    }
    const payload = {
      name: String(values.name).trim(),
      enabled: Boolean(values.enabled),
      trigger_type: nextTrigger,
      schedule_time: nextTrigger === "schedule" ? (String(values.schedule_time ?? "").trim() || null) : null,
      schedule_days: nextTrigger === "schedule" ? splitValues(values.schedule_days) : [],
      event_name: nextTrigger === "event" ? String(values.event_name?.value ?? "") : null,
      event_large_discount_only: nextTrigger === "event" && values.event_name?.value === "order_discount"
        ? Boolean(values.event_large_discount_only)
        : false,
      live_kind: nextTrigger === "live" ? String(values.live_kind?.value ?? "") : null,
      live_threshold: nextTrigger === "live" ? Number(values.live_threshold || DEFAULT_LIVE_THRESHOLD) : null,
      live_window_minutes: nextTrigger === "live" ? Number(values.live_window_minutes || DEFAULT_LIVE_WINDOW_MINUTES) : null,
      action: nextAction,
      channels: splitValues(values.channels),
      recipient_users: recipientUsers,
      recipient_roles: recipientRoles,
      message: String(values.message ?? "").trim() || null,
      prompt: nextTrigger === "schedule" ? (String(values.prompt ?? "").trim() || null) : null,
      updated_at: nowSurrealDateTime(),
    };
    try {
      if (data?.id) {
        await db.query(`UPDATE $id MERGE $payload`, {
          id: toRecordId(recordIdToString(data.id)),
          payload: data.created_by ? payload : { ...payload, created_by: user?.id ? toRecordId(recordIdToString(user.id)) : null },
        });
      } else {
        await db.query(`CREATE ${Tables.automation_rules} CONTENT $payload`, {
          payload: {
            ...payload,
            created_by: user?.id ? toRecordId(recordIdToString(user.id)) : null,
            created_at: nowSurrealDateTime(),
          },
        });
      }
      toast.success(t("toast:generic.saved"));
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  const userOptions: Option[] = (usersHook.data?.data ?? []).map((userRow) => {
    const roleName = userRow.user_role?.name ? ` · ${userRow.user_role.name}` : "";
    return {
      label: `${userDisplayName(userRow)}${roleName}`,
      value: recordIdToString(userRow.id),
    };
  });
  const roleOptions: Option[] = (rolesHook.data?.data ?? []).map((role) => ({
    label: role.name,
    value: recordIdToString(role.id),
  }));

  return (
    <Modal open={open} onClose={onClose} title={data ? t("automationRules.update", { name: data.name }) : t("automationRules.create")}>
      <form className="flex flex-col gap-4" onSubmit={protectFormSubmit(handleSubmit(save), {
        module: saveModule,
        description: getAccessRuleChildLabel(saveModule),
      })}>
        <InputField name="name" control={control} label={t("columns.name")} error={errors?.name?.message as string}/>
        <div>
          <Controller
            name="enabled"
            control={control}
            render={({ field }) => (
              <Switch checked={Boolean(field.value)} onChange={(event) => field.onChange(event.target.checked)}>
                {t("columns.active")}
              </Switch>
            )}
          />
        </div>
        <div>
          <label className="form-label">{t("automationRules.trigger")}</label>
          <Controller
            name="trigger_type"
            control={control}
            render={({ field }) => (
              <div className="flex gap-4">
                <div>
                  <Radio
                    name="automation-trigger"
                    checked={field.value === "schedule"}
                    onChange={() => field.onChange("schedule")}
                    label={t("automationRules.triggerSchedule")}
                  />
                </div>
                <div>
                  <Radio
                    name="automation-trigger"
                    checked={field.value === "event"}
                    onChange={() => field.onChange("event")}
                    label={t("automationRules.triggerEvent")}
                  />
                </div>
                <div>
                  <Radio
                    name="automation-trigger"
                    checked={field.value === "live"}
                    onChange={() => field.onChange("live")}
                    label={t("automationRules.triggerLive")}
                  />
                </div>
              </div>
            )}
          />
        </div>
        {triggerType === "schedule" && (
          <>
            <TimeField name="schedule_time" control={control} label={t("automationRules.scheduleTime")} error={errors?.schedule_time?.message as string}/>
            <div>
              <label className="form-label">{t("automationRules.scheduleDays")}</label>
              <Controller
                name="schedule_days"
                control={control}
                render={({ field }) => (
                  <ReactSelect
                    isMulti
                    value={field.value}
                    onChange={field.onChange}
                    options={WEEKDAYS.map((day) => ({
                      label: t(`automationRules.days.${day}`),
                      value: day,
                    }))}
                  />
                )}
              />
            </div>
          </>
        )}
        {triggerType === "event" && (
          <>
            <div>
              <label className="form-label">{t("automationRules.eventName")}</label>
              <Controller
                name="event_name"
                control={control}
                render={({ field }) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={EVENT_NAMES.map((name) => ({
                      label: t(`automationRules.events.${name}`),
                      value: name,
                    }))}
                  />
                )}
              />
            </div>
            {eventName === "order_discount" && (
              <div>
                <Controller
                  name="event_large_discount_only"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      checked={Boolean(field.value)}
                      onChange={(event) => field.onChange((event.currentTarget as HTMLInputElement).checked)}
                      label={t("automationRules.largeDiscountOnly")}
                    />
                  )}
                />
              </div>
            )}
            <p className="text-sm text-muted">{t("automationRules.eventAutoMessage")}</p>
          </>
        )}
        {triggerType === "live" && (
          <>
            <div>
              <label className="form-label">{t("automationRules.liveKind")}</label>
              <Controller
                name="live_kind"
                control={control}
                render={({ field }) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={AUTOMATION_LIVE_KINDS.map((kind) => ({
                      label: t(`automationRules.liveKinds.${kind}`),
                      value: kind,
                    }))}
                  />
                )}
              />
            </div>
            {(liveKind === "sync_conflicts" || liveKind === "excessive_staff_actions") && (
              <div>
                <InputField
                  name="live_window_minutes"
                  control={control}
                  type="number"
                  label={t("automationRules.liveWindowMinutes")}
                  error={errors?.live_window_minutes?.message as string}
                />
              </div>
            )}
            {liveKind === "excessive_staff_actions" && (
              <div>
                <InputField
                  name="live_threshold"
                  control={control}
                  type="number"
                  label={t("automationRules.liveThreshold")}
                  error={errors?.live_threshold?.message as string}
                />
              </div>
            )}
            <p className="text-sm text-muted">{t("automationRules.liveAutoMessage")}</p>
          </>
        )}
        {triggerType === "schedule" && (
          <div>
            <label className="form-label">{t("automationRules.action")}</label>
            <Controller
              name="action"
              control={control}
              render={({ field }) => (
                <ReactSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { label: t("automationRules.actions.send_sales_snapshot"), value: "send_sales_snapshot" },
                    { label: t("automationRules.actions.send_message"), value: "send_message" },
                    { label: t("automationRules.actions.run_prompt"), value: "run_prompt" },
                    { label: t("automationRules.actions.propose_write"), value: "propose_write" },
                  ]}
                />
              )}
            />
          </div>
        )}
        <div>
          <label className="form-label">{t("automationRules.channels")}</label>
          <Controller
            name="channels"
            control={control}
            render={({ field }) => (
              <ReactSelect
                isMulti
                value={field.value}
                onChange={field.onChange}
                options={[
                  { label: t("automationRules.channelOptions.in_app"), value: "in_app" },
                  { label: t("automationRules.channelOptions.email"), value: "email" },
                  { label: t("automationRules.channelOptions.sms"), value: "sms" },
                  { label: t("automationRules.channelOptions.whatsapp"), value: "whatsapp" },
                ]}
              />
            )}
          />
          {errors?.channels?.message ? <p className="text-sm text-danger-600">{String(errors.channels.message)}</p> : null}
        </div>
        <div>
          <label className="form-label">{t("automationRules.recipientUsers")}</label>
          <Controller
            name="recipient_users"
            control={control}
            render={({ field }) => (
              <ReactSelect isMulti value={field.value} onChange={field.onChange} options={userOptions}/>
            )}
          />
        </div>
        <div>
          <label className="form-label">{t("automationRules.recipientRoles")}</label>
          <Controller
            name="recipient_roles"
            control={control}
            render={({ field }) => (
              <ReactSelect isMulti value={field.value} onChange={field.onChange} options={roleOptions}/>
            )}
          />
        </div>
        {(triggerType === "live" || (triggerType === "schedule" && !isAutomationPromptAction(String(actionValue ?? "")))) && (
          <InputField name="message" control={control} label={t("automationRules.message")} error={errors?.message?.message as string}/>
        )}
        {triggerType === "schedule" && isAutomationPromptAction(String(actionValue ?? "")) && (
          <>
            <div>
              <label className="form-label">{t("automationRules.prompt")}</label>
              <Controller
                name="prompt"
                control={control}
                render={({ field }) => (
                  <Textarea
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    rows={5}
                    enableKeyboard={false}
                  />
                )}
              />
            </div>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                isLoading={checkingPrompt}
                onClick={() => void checkPrompt()}
              >
                {checkingPrompt ? t("automationRules.checkingPrompt") : t("automationRules.checkPrompt")}
              </Button>
              {!promptReady ? (
                <p className="text-sm text-muted">{t("automationRules.promptCheckRequired")}</p>
              ) : null}
            </div>
            {promptPreview ? (
              <div className="rounded-md border border-border bg-surface p-3 text-sm">
                <p className="mb-2 font-medium">{t("automationRules.promptPreview")}</p>
                <AiMarkdown compact>{promptPreview}</AiMarkdown>
              </div>
            ) : null}
          </>
        )}
        <Button type="submit" variant="primary" disabled={triggerType === "schedule" && (!promptReady || checkingPrompt)}>
          {t("common:actions.save")}
        </Button>
      </form>
    </Modal>
  );
};
