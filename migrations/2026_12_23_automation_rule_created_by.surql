-- Stamp the author so unattended Kashif tool runs use that user's modules.

DEFINE FIELD IF NOT EXISTS created_by ON automation_rule TYPE option<record<user>|null> PERMISSIONS FULL;
