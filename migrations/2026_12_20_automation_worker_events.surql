-- Always-on automation worker: event triggers, schedule run keys, and dedupe.

DEFINE FIELD IF NOT EXISTS event_name ON automation_rule TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS event_large_discount_only ON automation_rule TYPE option<bool|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_run_key ON automation_rule TYPE option<string|null> PERMISSIONS FULL;

DEFINE TABLE IF NOT EXISTS automation_event_run TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS rule ON automation_event_run TYPE record<automation_rule> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS event_table ON automation_event_run TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS event_id ON automation_event_run TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON automation_event_run TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS automation_event_run_unique ON automation_event_run FIELDS rule, event_id UNIQUE;

DEFINE TABLE IF NOT EXISTS automation_worker_cursor TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS table_name ON automation_worker_cursor TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_created_at ON automation_worker_cursor TYPE datetime PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_id ON automation_worker_cursor TYPE option<string|null> PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS automation_worker_cursor_table ON automation_worker_cursor FIELDS table_name UNIQUE;
