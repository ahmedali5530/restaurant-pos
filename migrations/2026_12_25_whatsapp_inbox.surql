-- WhatsApp inbox: unread counts, block, and staff takeover.

DEFINE FIELD IF NOT EXISTS unread_count ON whatsapp_conversation TYPE int DEFAULT 0 PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_read_at ON whatsapp_conversation TYPE option<datetime|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS blocked ON whatsapp_conversation TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS agent_taken ON whatsapp_conversation TYPE bool DEFAULT false PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS taken_by ON whatsapp_conversation TYPE option<string|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS taken_at ON whatsapp_conversation TYPE option<datetime|null> PERMISSIONS FULL;

UPDATE whatsapp_conversation SET
  unread_count = unread_count ?? 0,
  blocked = blocked ?? false,
  agent_taken = agent_taken ?? false;
