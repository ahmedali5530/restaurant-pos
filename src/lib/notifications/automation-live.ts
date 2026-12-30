export const AUTOMATION_LIVE_KINDS = [
  "sync_conflicts",
  "purchase_reorder",
  "stock_availability",
  "excessive_staff_actions",
  "anomaly_detection",
] as const;

export type AutomationLiveKind = (typeof AUTOMATION_LIVE_KINDS)[number];

export const AUTOMATION_LIVE_KIND_SET = new Set<string>(AUTOMATION_LIVE_KINDS);

export const DEFAULT_LIVE_THRESHOLD = 5;
export const DEFAULT_LIVE_WINDOW_MINUTES = 60;
