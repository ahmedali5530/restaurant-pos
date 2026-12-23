-- Custom read-only prompt actions for automation rules.

DEFINE FIELD IF NOT EXISTS prompt ON automation_rule TYPE option<string|null> PERMISSIONS FULL;
