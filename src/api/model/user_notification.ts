export type NotificationSeverity = "info" | "warning" | "critical";
export type NotificationSource = "rule" | "manual" | "system" | "security";

export interface UserNotification {
  id: string;
  recipient: unknown;
  title: string;
  body: string;
  severity: NotificationSeverity;
  source: NotificationSource;
  rule?: unknown;
  security_alert?: string | null;
  payload?: Record<string, unknown> | null;
  read_at?: string | null;
  archived_at?: string | null;
  created_at?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger_type: string;
  schedule_time?: string | null;
  schedule_days?: string[] | null;
  event_name?: string | null;
  event_large_discount_only?: boolean | null;
  live_kind?: string | null;
  live_threshold?: number | null;
  live_window_minutes?: number | null;
  last_run_key?: string | null;
  action: "send_sales_snapshot" | "send_message" | "run_prompt" | "propose_write" | string;
  channels: string[];
  recipient_users?: string[] | null;
  recipient_roles?: string[] | null;
  message?: string | null;
  prompt?: string | null;
  created_by?: unknown;
  created_at?: string;
  updated_at?: string | null;
  deleted_at?: string | null;
}
