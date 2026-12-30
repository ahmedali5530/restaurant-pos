-- Always-live automation rules: watch continuously instead of a clock or event.

DEFINE FIELD IF NOT EXISTS live_kind ON automation_rule TYPE none | string | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS live_threshold ON automation_rule TYPE none | number | null PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS live_window_minutes ON automation_rule TYPE none | number | null PERMISSIONS FULL;
