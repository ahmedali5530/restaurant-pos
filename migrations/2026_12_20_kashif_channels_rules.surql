-- User contact fields, in-app inbox, automation rules, and delivery log.

DEFINE FIELD IF NOT EXISTS email ON user TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS phone ON user TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS whatsapp ON user TYPE option<string|null> PERMISSIONS FULL;

DEFINE TABLE IF NOT EXISTS automation_rule TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS name ON automation_rule TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS enabled ON automation_rule TYPE bool DEFAULT true PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS trigger_type ON automation_rule TYPE string DEFAULT 'schedule' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS schedule_time ON automation_rule TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE schedule_days ON automation_rule TYPE option<array<string>|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS action ON automation_rule TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS channels ON automation_rule TYPE array<string> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE recipient_users ON automation_rule TYPE option<array<string>|null> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE recipient_roles ON automation_rule TYPE option<array<string>|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS message ON automation_rule TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON automation_rule TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS updated_at ON automation_rule TYPE option<datetime|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS deleted_at ON automation_rule TYPE option<datetime|null> PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS automation_rule_name ON automation_rule FIELDS name;

DEFINE TABLE IF NOT EXISTS user_notification TYPE NORMAL SCHEMAFULL CHANGEFEED 2w PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS recipient ON user_notification TYPE record<user> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS title ON user_notification TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS body ON user_notification TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS severity ON user_notification TYPE string DEFAULT 'info' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS source ON user_notification TYPE string DEFAULT 'system' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS rule ON user_notification TYPE option<record<automation_rule>|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS security_alert ON user_notification TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS payload ON user_notification TYPE option<object|null> FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS read_at ON user_notification TYPE option<datetime|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON user_notification TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS user_notification_recipient_unread ON user_notification FIELDS recipient, read_at, created_at;
DEFINE INDEX IF NOT EXISTS user_notification_security_alert ON user_notification FIELDS recipient, security_alert;

DEFINE TABLE IF NOT EXISTS notification_delivery TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS rule ON notification_delivery TYPE option<record<automation_rule>|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS recipient ON notification_delivery TYPE option<record<user>|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS channel ON notification_delivery TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS status ON notification_delivery TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS error ON notification_delivery TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON notification_delivery TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS notification_delivery_created ON notification_delivery FIELDS created_at;
