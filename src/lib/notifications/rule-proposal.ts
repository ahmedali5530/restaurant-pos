import type {ImportRecord} from "@/lib/data-import/types.ts";
import type {ImportDbLike} from "@/lib/data-import/types.ts";
import {fetchChannelConfig} from "@/lib/notifications/channel.client.ts";
import {
  loadRecipientRoles,
  loadRecipientUsers,
  roleMatchesRecipientToken,
  userDisplayName,
  userMatchesRecipientToken,
} from "@/lib/notifications/rule-recipients.ts";
import {AUTOMATION_EVENT_LIST, AUTOMATION_EVENT_NAME_SET} from "@/lib/notifications/automation-events.ts";
import {AUTOMATION_LIVE_KIND_SET, AUTOMATION_LIVE_KINDS} from "@/lib/notifications/automation-live.ts";

const splitList = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? "").split(/[,;]/).map((item) => item.trim()).filter(Boolean);
};

export async function annotateAutomationRuleProposal(
  db: ImportDbLike,
  records: ImportRecord[],
): Promise<void> {
  let smtpConfigured = true;
  let smsConfigured = true;
  let whatsappConfigured = true;
  try {
    smtpConfigured = (await fetchChannelConfig("email")).configured;
  } catch {
    smtpConfigured = false;
  }
  try {
    smsConfigured = (await fetchChannelConfig("sms")).configured;
  } catch {
    smsConfigured = false;
  }
  try {
    whatsappConfigured = (await fetchChannelConfig("whatsapp")).configured;
  } catch {
    whatsappConfigured = false;
  }

  const users = await loadRecipientUsers(db);
  const roles = await loadRecipientRoles(db);

  for (const record of records) {
    const channels = splitList(record.values.channels);
    const recipientUsers = splitList(record.values.recipient_users);
    const recipientRoles = splitList(record.values.recipient_roles);
    if (!recipientUsers.length && !recipientRoles.length) {
      record.issues.push({
        field: "recipient_users",
        code: "cross_field",
        severity: "error",
        message: "At least one recipient user or role is required",
      });
    }

    if (channels.includes("email") && !smtpConfigured) {
      record.issues.push({
        field: "channels",
        code: "cross_field",
        severity: "error",
        message: "Email is not configured",
      });
    }
    if (channels.includes("sms") && !smsConfigured) {
      record.issues.push({
        field: "channels",
        code: "cross_field",
        severity: "error",
        message: "SMS is not configured",
      });
    }
    if (channels.includes("whatsapp") && !whatsappConfigured) {
      record.issues.push({
        field: "channels",
        code: "cross_field",
        severity: "error",
        message: "WhatsApp is not configured",
      });
    }

    const triggerType = String(record.values.trigger_type ?? "schedule").trim() || "schedule";
    const action = triggerType === "event" || triggerType === "live"
      ? "send_message"
      : String(record.values.action ?? "").trim();
    if (triggerType === "schedule" && !action) {
      record.issues.push({
        field: "action",
        code: "required",
        severity: "error",
        message: "action is required for schedule rules",
      });
    }
    if (action && !["send_sales_snapshot", "send_message", "run_prompt", "propose_write"].includes(action)) {
      record.issues.push({
        field: "action",
        code: "cross_field",
        severity: "error",
        message: `Unsupported action: ${action}`,
      });
    }

    if (!["schedule", "event", "live"].includes(triggerType)) {
      record.issues.push({
        field: "trigger_type",
        code: "cross_field",
        severity: "error",
        message: "trigger_type must be schedule, event, or live",
      });
    }
    const scheduleTime = String(record.values.schedule_time ?? "").trim();
    if (scheduleTime && !/^\d{2}:\d{2}$/.test(scheduleTime)) {
      record.issues.push({
        field: "schedule_time",
        code: "cross_field",
        severity: "error",
        message: "schedule_time must be HH:mm",
      });
    }
    if (triggerType === "schedule" && !scheduleTime) {
      record.issues.push({
        field: "schedule_time",
        code: "required",
        severity: "error",
        message: "schedule_time is required for schedule rules",
      });
    }
    const eventName = String(record.values.event_name ?? "").trim();
    if (triggerType === "event" && !AUTOMATION_EVENT_NAME_SET.has(eventName)) {
      record.issues.push({
        field: "event_name",
        code: "required",
        severity: "error",
        message: `event_name must be one of: ${AUTOMATION_EVENT_LIST}`,
      });
    }
    const liveKind = String(record.values.live_kind ?? "").trim();
    if (triggerType === "live" && !AUTOMATION_LIVE_KIND_SET.has(liveKind)) {
      record.issues.push({
        field: "live_kind",
        code: "required",
        severity: "error",
        message: `live_kind must be one of: ${AUTOMATION_LIVE_KINDS.join(", ")}`,
      });
    }
    const largeOnly = record.values.event_large_discount_only;
    const largeOnlyOn = largeOnly === true || largeOnly === "true" || largeOnly === "1" || largeOnly === "yes";
    if (largeOnlyOn && eventName !== "order_discount") {
      record.issues.push({
        field: "event_large_discount_only",
        code: "cross_field",
        severity: "error",
        message: "event_large_discount_only is only valid for order_discount events",
      });
    }
    if ((action === "run_prompt" || action === "propose_write") && !String(record.values.prompt ?? "").trim()) {
      record.issues.push({
        field: "prompt",
        code: "required",
        severity: "error",
        message: "prompt is required for run_prompt or propose_write",
      });
    }
    if (triggerType === "schedule" && action === "send_message" && !String(record.values.message ?? "").trim()) {
      record.issues.push({
        field: "message",
        code: "required",
        severity: "error",
        message: "message is required for send_message",
      });
    }

    for (const token of recipientUsers) {
      const match = users.find((user) => userMatchesRecipientToken(token, user));
      if (!match) {
        record.issues.push({
          field: "recipient_users",
          code: "cross_field",
          severity: "error",
          message: `User not found: ${token}`,
        });
        continue;
      }
      if (channels.includes("email") && !String(match.email ?? "").trim()) {
        record.issues.push({
          field: "recipient_users",
          code: "cross_field",
          severity: "warning",
          message: `${userDisplayName(match)} has no email; email delivery will skip this user`,
        });
      }
      if (channels.includes("sms") && !String(match.phone ?? "").trim()) {
        record.issues.push({
          field: "recipient_users",
          code: "cross_field",
          severity: "warning",
          message: `${userDisplayName(match)} has no phone; SMS delivery will skip this user`,
        });
      }
      if (channels.includes("whatsapp") && !String(match.whatsapp ?? match.phone ?? "").trim()) {
        record.issues.push({
          field: "recipient_users",
          code: "cross_field",
          severity: "warning",
          message: `${userDisplayName(match)} has no WhatsApp number; WhatsApp delivery will skip this user`,
        });
      }
    }

    for (const token of recipientRoles) {
      if (!roles.some((role) => roleMatchesRecipientToken(token, role))) {
        record.issues.push({
          field: "recipient_roles",
          code: "cross_field",
          severity: "error",
          message: `Role not found: ${token}`,
        });
      }
    }
  }
}
