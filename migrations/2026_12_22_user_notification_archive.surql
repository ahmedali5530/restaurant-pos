-- Archive inbox notifications without deleting the stored row.

DEFINE FIELD IF NOT EXISTS archived_at ON user_notification TYPE option<datetime|null> PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS user_notification_recipient_archived ON user_notification FIELDS recipient, archived_at, created_at;
