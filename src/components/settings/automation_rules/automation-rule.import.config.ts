import {Tables} from "@/api/db/tables.ts";
import type {ImportConfiguration, ImportDbLike, ImportField, ImportRecord} from "@/lib/data-import/types.ts";
import {parseImportBool, type TFunc} from "@/lib/data-import/helpers.ts";
import {optionalIdField, resolveUpdateMatchesByIdOrLegacy} from "@/lib/data-import/match-by-id.ts";
import {assertCsvMatchValues, buildMatchConditions, findCsvImportMatches} from "@/utils/csv-import.ts";
import {nowSurrealDateTime} from "@/lib/datetime.ts";
import {annotateAutomationRuleProposal} from "@/lib/notifications/rule-proposal.ts";
import {resolveRecipientRoleIds, resolveRecipientUserIds} from "@/lib/notifications/rule-recipients.ts";
import {permanentlyDeleteAutomationRule} from "@/lib/notifications/delete-rule.ts";
import {fetchChannelConfig} from "@/lib/notifications/channel.client.ts";
import {AUTOMATION_EVENT_LIST, AUTOMATION_EVENT_NAME_SET} from "@/lib/notifications/automation-events.ts";
import {
  AUTOMATION_LIVE_KINDS,
  AUTOMATION_LIVE_KIND_SET,
  DEFAULT_LIVE_THRESHOLD,
  DEFAULT_LIVE_WINDOW_MINUTES,
} from "@/lib/notifications/automation-live.ts";

const splitList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value ?? "")
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const ALLOWED_CHANNELS = new Set(["in_app", "email", "sms", "whatsapp"]);
const ALLOWED_ACTIONS = new Set(["send_sales_snapshot", "send_message", "run_prompt", "propose_write"]);
const ALLOWED_TRIGGERS = new Set(["schedule", "event", "live"]);
const ALLOWED_EVENTS = AUTOMATION_EVENT_NAME_SET;

export function createAutomationRuleImportConfig({db, t}: {db: ImportDbLike; t: TFunc}): ImportConfiguration {
  const fields: ImportField[] = [
    optionalIdField(t),
    {name: "name", label: t("admin:columns.name"), type: "string", required: true},
    {name: "enabled", label: t("admin:columns.active"), type: "boolean", defaultValue: true},
    {name: "trigger_type", label: t("admin:automationRules.trigger"), type: "string", defaultValue: "schedule"},
    {name: "schedule_time", label: t("admin:automationRules.scheduleTime"), type: "string", optional: true},
    {name: "schedule_days", label: t("admin:automationRules.scheduleDays"), type: "string", optional: true},
    {name: "event_name", label: t("admin:automationRules.eventName"), type: "string", optional: true},
    {name: "event_large_discount_only", label: t("admin:automationRules.largeDiscountOnly"), type: "boolean", optional: true},
    {name: "live_kind", label: t("admin:automationRules.liveKind"), type: "string", optional: true},
    {name: "live_threshold", label: t("admin:automationRules.liveThreshold"), type: "number", optional: true},
    {name: "live_window_minutes", label: t("admin:automationRules.liveWindowMinutes"), type: "number", optional: true},
    {name: "action", label: t("admin:automationRules.action"), type: "string", optional: true},
    {name: "channels", label: t("admin:automationRules.channels"), type: "string", required: true},
    {name: "recipient_users", label: t("admin:automationRules.recipientUsers"), type: "string", optional: true},
    {name: "recipient_roles", label: t("admin:automationRules.recipientRoles"), type: "string", optional: true},
    {name: "message", label: t("admin:automationRules.message"), type: "string", optional: true},
    {name: "prompt", label: t("admin:automationRules.prompt"), type: "string", optional: true},
  ];

  return {
    id: "automation_rules",
    entityLabel: t("admin:automationRules.entity", {defaultValue: "Automation rule"}),
    shape: "records",
    fields,
    matchFields: ["name"],
    defaultMode: "create",
    db,
    extractionInstructions:
      `Extract automation rules with name, trigger_type schedule, event, or live. Schedule rules need schedule_time HH:mm, optional schedule_days, and action send_sales_snapshot, send_message, run_prompt, or propose_write. Event rules need event_name one of: ${AUTOMATION_EVENT_LIST}; event_large_discount_only is optional for discounts. Event rules send the event details automatically, so action and message can be omitted. Live rules need live_kind one of: ${AUTOMATION_LIVE_KINDS.join(", ")}; optional live_threshold and live_window_minutes. Live rules stay always-on, notify on findings, and keep writes gated in the inbox until a recipient confirms. Channels in_app, email, sms, and/or whatsapp. Recipient user ids or names, optional recipient role ids or names. Recipients are saved as user and role ids. Schedule send_message needs message. run_prompt needs a read-only prompt. propose_write needs a prompt that may propose writes for later Confirm.`,
    onValidateRecords: async (_config, records) => {
      await annotateAutomationRuleProposal(db, records);
    },
    onImportRow: async (record: ImportRecord, ctx) => {
      const values = record.values;
      const name = String(values.name ?? "").trim();
      const triggerType = String(values.trigger_type ?? "schedule").trim() || "schedule";
      const action = triggerType === "event" || triggerType === "live" ? "send_message" : String(values.action ?? "").trim();
      const channels = splitList(values.channels);
      if (!name) throw new Error(t("validation:required"));
      if (!ALLOWED_ACTIONS.has(action)) throw new Error(`Unsupported action: ${action}`);
      if (!channels.length || channels.some((channel) => !ALLOWED_CHANNELS.has(channel))) {
        throw new Error("channels must be in_app, email, sms, and/or whatsapp");
      }
      if (channels.includes("email") && !(await fetchChannelConfig("email")).configured) {
        throw new Error("Email is not configured");
      }
      if (channels.includes("sms") && !(await fetchChannelConfig("sms")).configured) {
        throw new Error("SMS is not configured");
      }
      if (channels.includes("whatsapp") && !(await fetchChannelConfig("whatsapp")).configured) {
        throw new Error("WhatsApp is not configured");
      }
      const recipientUsers = await resolveRecipientUserIds(db, splitList(values.recipient_users));
      const recipientRoles = await resolveRecipientRoleIds(db, splitList(values.recipient_roles));
      if (!recipientUsers.length && !recipientRoles.length) {
        throw new Error("At least one recipient user or role is required");
      }
      if (triggerType === "schedule" && action === "send_message" && !String(values.message ?? "").trim()) {
        throw new Error("message is required for send_message");
      }
      if ((action === "run_prompt" || action === "propose_write") && !String(values.prompt ?? "").trim()) {
        throw new Error("prompt is required for run_prompt or propose_write");
      }
      if (!ALLOWED_TRIGGERS.has(triggerType)) throw new Error("trigger_type must be schedule, event, or live");
      const scheduleTime = String(values.schedule_time ?? "").trim();
      if (scheduleTime && !/^\d{2}:\d{2}$/.test(scheduleTime)) {
        throw new Error("schedule_time must be HH:mm");
      }
      if (triggerType === "schedule" && !scheduleTime) {
        throw new Error("schedule_time is required for schedule rules");
      }
      const eventName = String(values.event_name ?? "").trim();
      if (triggerType === "event" && !ALLOWED_EVENTS.has(eventName)) {
        throw new Error(`event_name must be one of: ${AUTOMATION_EVENT_LIST}`);
      }
      const liveKind = String(values.live_kind ?? "").trim();
      if (triggerType === "live" && !AUTOMATION_LIVE_KIND_SET.has(liveKind)) {
        throw new Error(`live_kind must be one of: ${AUTOMATION_LIVE_KINDS.join(", ")}`);
      }
      const largeDiscountOnly = triggerType === "event" && eventName === "order_discount"
        ? parseImportBool(values.event_large_discount_only)
        : false;
      const liveThreshold = Number(values.live_threshold);
      const liveWindow = Number(values.live_window_minutes);

      const payload = {
        name,
        enabled: values.enabled === undefined || values.enabled === null || values.enabled === ""
          ? true
          : parseImportBool(values.enabled),
        trigger_type: triggerType,
        schedule_time: triggerType === "schedule" ? (scheduleTime || null) : null,
        schedule_days: triggerType === "schedule" ? splitList(values.schedule_days) : [],
        event_name: triggerType === "event" ? eventName : null,
        event_large_discount_only: largeDiscountOnly,
        live_kind: triggerType === "live" ? liveKind : null,
        live_threshold: triggerType === "live"
          ? (Number.isFinite(liveThreshold) && liveThreshold > 0 ? liveThreshold : DEFAULT_LIVE_THRESHOLD)
          : null,
        live_window_minutes: triggerType === "live"
          ? (Number.isFinite(liveWindow) && liveWindow > 0 ? liveWindow : DEFAULT_LIVE_WINDOW_MINUTES)
          : null,
        action,
        channels,
        recipient_users: recipientUsers,
        recipient_roles: recipientRoles,
        message: String(values.message ?? "").trim() || null,
        prompt: triggerType === "schedule" ? (String(values.prompt ?? "").trim() || null) : null,
        updated_at: nowSurrealDateTime(),
      };

      const idRaw = String(values.id ?? "").trim();
      if (!idRaw) {
        assertCsvMatchValues({name}, ctx.matchFields, (field) => t("common:csvImport.emptyMatchValue", {field}));
      }
      const existing = await resolveUpdateMatchesByIdOrLegacy(db, Tables.automation_rules, {
        mode: ctx.mode,
        id: idRaw,
        softDelete: true,
        legacy: async () => {
          const conditions = buildMatchConditions({name}, ["name"], (_field, value) => ({
            column: "name",
            value,
          }));
          return findCsvImportMatches(db, Tables.automation_rules, conditions);
        },
      });

      if (ctx.mode !== "create" && existing.length === 1) {
        await db.query(`UPDATE $id MERGE $payload`, {id: existing[0].id, payload});
        return;
      }
      if (ctx.mode === "update") {
        throw new Error(t("common:csvImport.recordNotFound"));
      }
      await db.query(
        `CREATE ${Tables.automation_rules} CONTENT $payload`,
        {payload: {...payload, created_at: nowSurrealDateTime()}},
      );
    },
  };
}

export function createAutomationRuleDeleteConfig({db, t}: {db: ImportDbLike; t: TFunc}): ImportConfiguration {
  return {
    id: "automation_rules",
    entityLabel: t("admin:automationRules.entity", {defaultValue: "Automation rule"}),
    shape: "records",
    fields: [
      optionalIdField(t),
      {name: "name", label: t("admin:columns.name"), type: "string", required: true},
    ],
    matchFields: ["name"],
    defaultMode: "update",
    db,
    extractionInstructions: "Delete automation rules matched by id or name.",
    onImportRow: async (record: ImportRecord) => {
      const name = String(record.values.name ?? "").trim();
      const idRaw = String(record.values.id ?? "").trim();
      const existing = await resolveUpdateMatchesByIdOrLegacy(db, Tables.automation_rules, {
        mode: "update",
        id: idRaw,
        softDelete: true,
        legacy: async () => {
          const conditions = buildMatchConditions({name}, ["name"], (_field, value) => ({
            column: "name",
            value,
          }));
          return findCsvImportMatches(db, Tables.automation_rules, conditions);
        },
      });
      if (existing.length !== 1) {
        throw new Error(t("common:csvImport.recordNotFound"));
      }
      await permanentlyDeleteAutomationRule(db, String(existing[0].id));
    },
  };
}
