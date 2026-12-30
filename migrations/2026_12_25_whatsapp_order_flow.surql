-- WhatsApp order flow: cart, pending prompts, and the last placed order.

DEFINE FIELD IF NOT EXISTS cart ON whatsapp_conversation TYPE option<array|null> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE cart ON whatsapp_conversation TYPE any PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS pending ON whatsapp_conversation TYPE option<object|null> PERMISSIONS FULL;
DEFINE FIELD OVERWRITE pending ON whatsapp_conversation TYPE option<object|null> FLEXIBLE PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS last_order ON whatsapp_conversation TYPE option<record<order>|null> PERMISSIONS FULL;
