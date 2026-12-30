export const AUTOMATION_EVENT_NAMES = [
  "order_void",
  "order_refund",
  "order_discount",
  "OrderCancelled",
  "OrderCreated",
  "SaleCompleted",
  "InvoiceCreated",
  "PaymentCompleted",
  "CustomerCreated",
  "DayClosed",
  "PurchaseReceived",
  "PurchaseReturned",
  "WasteRecorded",
  "InventoryAdjusted",
  "InventoryDocumentAdjusted",
  "InventoryIssued",
  "IssueReturned",
  "InventoryTransferred",
  "ProductionCompleted",
  "InventoryPosted",
  "InventoryReversed",
  "StockCountCompleted",
  "PayrollPosted",
  "JournalPosted",
  "JournalReversed",
  "clock_in",
  "clock_out",
  "new_employee",
  "WhatsAppConversationStarted",
  "WhatsAppMessageReceived",
  "WhatsAppOrderPlaced",
  "WhatsAppOrderAccepted",
  "WhatsAppOrderReady",
  "WhatsAppOrderOutForDelivery",
  "WhatsAppOrderCancelled",
] as const;

export type AutomationEventName = (typeof AUTOMATION_EVENT_NAMES)[number];

export const AUTOMATION_EVENT_NAME_SET = new Set<string>(AUTOMATION_EVENT_NAMES);

export const AUTOMATION_EVENT_LIST = AUTOMATION_EVENT_NAMES.join(", ");
