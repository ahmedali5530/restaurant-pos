-- WhatsApp order channel and validated delivery drop for the current chat.

DEFINE FIELD IF NOT EXISTS fulfillment ON whatsapp_conversation TYPE option<object|null> FLEXIBLE PERMISSIONS FULL;
