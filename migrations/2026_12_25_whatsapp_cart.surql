-- WhatsApp inbound carts: dish lines and a pending size/choice prompt.

DEFINE FIELD IF NOT EXISTS cart ON whatsapp_conversation TYPE option<array|null> PERMISSIONS FULL;
DEFINE FIELD IF NOT EXISTS pending ON whatsapp_conversation TYPE option<object|null> PERMISSIONS FULL;
