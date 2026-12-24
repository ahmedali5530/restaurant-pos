-- WhatsApp inbound chats: one conversation per phone, messages deduped by provider id.

DEFINE TABLE IF NOT EXISTS whatsapp_conversation TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS phone ON whatsapp_conversation TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS customer ON whatsapp_conversation TYPE option<record<customer>|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS customer_name ON whatsapp_conversation TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_message_at ON whatsapp_conversation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_preview ON whatsapp_conversation TYPE string DEFAULT '' PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON whatsapp_conversation TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS whatsapp_conversation_phone ON whatsapp_conversation FIELDS phone UNIQUE;
DEFINE INDEX IF NOT EXISTS whatsapp_conversation_last_message ON whatsapp_conversation FIELDS last_message_at;

DEFINE TABLE IF NOT EXISTS whatsapp_message TYPE NORMAL SCHEMAFULL PERMISSIONS NONE;
DEFINE FIELD IF NOT EXISTS conversation ON whatsapp_message TYPE record<whatsapp_conversation> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS direction ON whatsapp_message TYPE string ASSERT $value INSIDE ['in', 'out'] PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS body ON whatsapp_message TYPE string PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS provider_message_id ON whatsapp_message TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS created_at ON whatsapp_message TYPE datetime DEFAULT time::now() PERMISSIONS FULL;
DEFINE INDEX IF NOT EXISTS whatsapp_message_conversation ON whatsapp_message FIELDS conversation, created_at;
DEFINE INDEX IF NOT EXISTS whatsapp_message_provider_id ON whatsapp_message FIELDS provider_message_id UNIQUE;
