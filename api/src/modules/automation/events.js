'use strict';

const { getClient } = require('../../lib/surreal-client');
const {
  rowsOf,
  recordId,
  appTimezone,
} = require('./helpers');

const EVENT_NAMES = [
  'order_void',
  'order_refund',
  'order_discount',
  'OrderCancelled',
  'OrderCreated',
  'SaleCompleted',
  'InvoiceCreated',
  'PaymentCompleted',
  'CustomerCreated',
  'DayClosed',
  'PurchaseReceived',
  'PurchaseReturned',
  'WasteRecorded',
  'InventoryAdjusted',
  'InventoryDocumentAdjusted',
  'InventoryIssued',
  'IssueReturned',
  'InventoryTransferred',
  'ProductionCompleted',
  'InventoryPosted',
  'InventoryReversed',
  'StockCountCompleted',
  'PayrollPosted',
  'JournalPosted',
  'JournalReversed',
  'clock_in',
  'clock_out',
  'new_employee',
  'WhatsAppConversationStarted',
  'WhatsAppMessageReceived',
  'WhatsAppOrderPlaced',
  'WhatsAppOrderAccepted',
  'WhatsAppOrderReady',
  'WhatsAppOrderOutForDelivery',
  'WhatsAppOrderCancelled',
];

const WHATSAPP_PROGRESS_EVENTS = {
  accepted: 'WhatsAppOrderAccepted',
  ready: 'WhatsAppOrderReady',
  out_for_delivery: 'WhatsAppOrderOutForDelivery',
  cancelled: 'WhatsAppOrderCancelled',
};

const EVENT_NAME_SET = new Set(EVENT_NAMES);

const IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

const INVENTORY_POST_TABLES = [
  { table: 'inventory_purchase', extraEvents: ['PurchaseReceived'], fetch: 'items, items.item, supplier, location, store, posted_by, created_by' },
  { table: 'inventory_purchase_return', extraEvents: ['PurchaseReturned'], fetch: 'items, items.item, purchase, location, store, posted_by, created_by' },
  { table: 'inventory_item_waste', extraEvents: ['WasteRecorded'], fetch: 'items, items.item, location, store, posted_by, created_by' },
  { table: 'inventory_issue', extraEvents: ['InventoryIssued'], fetch: 'items, items.item, issued_to, kitchen, location, store, posted_by, created_by' },
  { table: 'inventory_issue_return', extraEvents: ['IssueReturned'], fetch: 'items, items.item, issuance, kitchen, location, store, posted_by, created_by' },
  { table: 'stock_transfer', extraEvents: ['InventoryTransferred'], fetch: 'from_location, to_location, from_store, to_store, from_kitchen, to_kitchen, posted_by, created_by' },
];

const INVENTORY_REVERSE_TABLES = [
  'inventory_purchase',
  'inventory_purchase_return',
  'inventory_item_waste',
  'inventory_issue',
  'inventory_issue_return',
  'stock_transfer',
  'inventory_adjustment',
  'production_batch',
];

function source(config) {
  return {
    where: '',
    events: [],
    expand: null,
    timeFields: null,
    ...config,
  };
}

const EVENT_SOURCES = [
  source({ key: 'order_void', table: 'order_void', timeField: 'created_at', events: ['order_void'], expand: 'void' }),
  source({ key: 'order_refund', table: 'order_refund', timeField: 'created_at', events: ['order_refund'] }),
  source({ key: 'order_discount', table: 'order_discount', timeField: 'created_at', events: ['order_discount'] }),
  source({ key: 'OrderCreated', table: 'order', timeField: 'created_at', events: ['OrderCreated'] }),
  source({
    key: 'order_paid',
    table: 'order',
    timeField: 'completed_at',
    where: "status = 'Paid' AND completed_at != none",
    events: ['SaleCompleted', 'InvoiceCreated'],
    expand: 'paid',
  }),
  source({
    key: 'OrderCancelled',
    table: 'order',
    timeField: 'updated_at',
    where: "status = 'Cancelled' AND updated_at != none",
    events: ['OrderCancelled'],
  }),
  source({ key: 'CustomerCreated', table: 'customer', timeField: 'created_at', events: ['CustomerCreated'] }),
  source({
    key: 'DayClosed',
    table: 'day_closing',
    timeField: 'closed_at',
    where: "closed_at != none AND status = 'completed'",
    events: ['DayClosed'],
  }),
  ...INVENTORY_POST_TABLES.flatMap((entry) => [
    source({
      key: `${entry.table}:posted`,
      table: entry.table,
      timeField: 'posted_at',
      where: 'posted_at != none',
      events: ['InventoryPosted', ...entry.extraEvents],
    }),
  ]),
  source({
    key: 'inventory_adjustment:posted',
    table: 'inventory_adjustment',
    timeField: 'posted_at',
    where: 'posted_at != none',
    events: ['InventoryDocumentAdjusted', 'InventoryAdjusted'],
  }),
  source({
    key: 'ProductionCompleted',
    table: 'production_batch',
    timeField: 'completed_at',
    where: "completed_at != none AND status = 'completed'",
    events: ['ProductionCompleted'],
  }),
  ...INVENTORY_REVERSE_TABLES.map((table) => source({
    key: `${table}:voided`,
    table,
    timeField: 'voided_at',
    where: 'voided_at != none',
    events: ['InventoryReversed'],
  })),
  source({
    key: 'StockCountCompleted',
    table: 'kitchen_reconciliation',
    timeField: 'verified_at',
    where: "verified_at != none AND status = 'verified'",
    events: ['StockCountCompleted'],
  }),
  source({
    key: 'PayrollPosted',
    table: 'payroll_run',
    timeField: 'approved_at',
    where: 'approved_at != none',
    events: ['PayrollPosted'],
  }),
  source({
    key: 'JournalPosted',
    table: 'account_journal_entry',
    timeField: 'updated_at',
    timeFields: ['updated_at', 'created_at'],
    where: "status = 'posted'",
    events: ['JournalPosted'],
  }),
  source({
    key: 'JournalReversed',
    table: 'account_journal_entry',
    timeField: 'updated_at',
    timeFields: ['updated_at', 'created_at'],
    where: "status = 'reversed'",
    events: ['JournalReversed'],
  }),
  source({ key: 'clock_in', table: 'time_entry', timeField: 'clock_in', events: ['clock_in'] }),
  source({
    key: 'clock_out',
    table: 'time_entry',
    timeField: 'clock_out',
    where: 'clock_out != none',
    events: ['clock_out'],
  }),
  source({ key: 'new_employee', table: 'employee', timeField: 'created_at', events: ['new_employee'] }),
  source({
    key: 'WhatsAppConversationStarted',
    table: 'whatsapp_conversation',
    timeField: 'created_at',
    events: ['WhatsAppConversationStarted'],
  }),
  source({
    key: 'WhatsAppMessageReceived',
    table: 'whatsapp_message',
    timeField: 'created_at',
    where: "direction = 'in'",
    events: ['WhatsAppMessageReceived'],
  }),
  source({
    key: 'WhatsAppOrderPlaced',
    table: 'order',
    timeField: 'created_at',
    where: "tags CONTAINS 'WhatsApp'",
    events: ['WhatsAppOrderPlaced'],
  }),
  source({
    key: 'whatsapp_progress',
    table: 'order_progress_notice',
    timeField: 'updated_at',
    timeFields: ['updated_at', 'created_at'],
    where: "channel = 'whatsapp' AND status IN ['sent', 'skipped'] AND milestone IN ['accepted', 'ready', 'out_for_delivery', 'cancelled']",
    events: [
      'WhatsAppOrderAccepted',
      'WhatsAppOrderReady',
      'WhatsAppOrderOutForDelivery',
      'WhatsAppOrderCancelled',
    ],
    expand: 'whatsapp_progress',
  }),
];

function assertIdent(value, label) {
  if (!IDENT.test(String(value || ''))) {
    throw new Error(`Invalid ${label}: ${value}`);
  }
}

function rowStamp(row, sourceConfig) {
  const fields = sourceConfig.timeFields || [sourceConfig.timeField];
  for (const field of fields) {
    if (row?.[field]) return row[field];
  }
  return null;
}

function compareSourceCursor(row, cursor, sourceConfig) {
  const stamp = rowStamp(row, sourceConfig);
  if (!stamp) return -1;
  const created = new Date(stamp).getTime();
  const last = new Date(cursor.last_created_at).getTime();
  if (created > last) return 1;
  if (created < last) return -1;
  const id = recordId(row.id);
  const lastId = String(cursor.last_id || '');
  if (!lastId) return 1;
  if (id > lastId) return 1;
  if (id < lastId) return -1;
  return 0;
}

function loadableId(value, tableHint) {
  if (value == null || value === '') return '';
  if (typeof value === 'string') {
    if (value.includes(':')) return value;
    return tableHint ? `${tableHint}:${value}` : value;
  }
  const token = recordId(value);
  if (token.includes(':')) return token;
  if (typeof value === 'object' && value.id != null && value.id !== value) {
    return loadableId(value.id, tableHint || value.tb);
  }
  if (tableHint && token) return `${tableHint}:${token}`;
  return token;
}

function asRecordRef(id, tableHint) {
  const token = loadableId(id, tableHint);
  if (!token) return null;
  if (typeof token === 'object') return token;
  const text = String(token);
  const sep = text.indexOf(':');
  if (sep <= 0) return token;
  return { tb: text.slice(0, sep), id: text.slice(sep + 1) };
}

async function loadRecord(id, fetchClause, tableHint) {
  const record = asRecordRef(id, tableHint);
  if (!record) return null;
  const db = await getClient();
  const token = recordId(record);
  const table = token.includes(':') ? token.split(':')[0] : (tableHint || '');
  const raw = token.includes(':') ? token.split(':').slice(1).join(':') : token;
  if (!table || !raw) return null;
  const sql = fetchClause
    ? `SELECT * FROM type::record($table, $raw) FETCH ${fetchClause}`
    : 'SELECT * FROM type::record($table, $raw)';
  const rows = rowsOf(await db.query(sql, { table, raw }));
  return rows[0] || null;
}

async function queryRows(sql, params) {
  const db = await getClient();
  return rowsOf(await db.query(sql, params));
}

function personName(value) {
  if (!value) return '';
  if (typeof value === 'string') return value.includes(':') ? '' : value;
  const userName = `${value.first_name ?? ''} ${value.last_name ?? ''}`.trim();
  if (userName) return userName;
  if (value.name) return String(value.name);
  if (value.login) return String(value.login);
  return '';
}

function named(value) {
  if (!value) return '';
  if (typeof value === 'object') {
    if (value.name) return String(value.name);
    if (value.number != null && value.number !== '') return String(value.number);
    return personName(value);
  }
  return '';
}

function itemName(item) {
  if (!item) return 'Item';
  if (item.item && typeof item.item === 'object' && item.item.name) return String(item.item.name);
  if (item.menu) return String(item.menu);
  if (item.name) return String(item.name);
  return 'Item';
}

function formatWhen(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: appTimezone(),
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

function formatMoney(value) {
  if (value == null || value === '') return '';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return amount.toFixed(2).replace(/\.00$/, '');
}

function invoiceLabel(order) {
  if (!order || typeof order !== 'object') return '';
  if (order.invoice_display) return String(order.invoice_display);
  if (order.invoice_number != null) {
    const prefix = order.invoice_prefix ? String(order.invoice_prefix) : '';
    return `${prefix}${order.invoice_number}`;
  }
  return '';
}

function tableLabel(table) {
  if (!table || typeof table !== 'object') return '';
  const name = table.name ? String(table.name) : '';
  const number = table.number != null && table.number !== '' ? String(table.number) : '';
  if (name && number && name !== number && !`${name}`.endsWith(number)) return `${name}${number}`;
  return name || number;
}

function orderPlace(order) {
  if (!order || typeof order !== 'object') return '';
  const table = tableLabel(order.table);
  const type = named(order.order_type);
  return [table, type].filter(Boolean).join(' · ');
}

function formatOrderItems(items, quantityOverride) {
  const lines = (items || []).filter(Boolean).map((item) => {
    const qty = quantityOverride != null ? quantityOverride : (item.quantity ?? 1);
    const priceNumber = Number(item.price);
    const price = Number.isFinite(priceNumber) && priceNumber > 0 ? ` @ ${formatMoney(priceNumber)}` : '';
    return `${qty} x ${itemName(item)}${price}`;
  });
  return lines;
}

function inventoryItemLines(items) {
  return (items || []).filter(Boolean).map((line) => {
    const qty = line.quantity ?? line.quantity_change ?? line.entered_quantity ?? '';
    const name = named(line.item) || itemName(line);
    return qty === '' ? name : `${qty} x ${name}`;
  });
}

function pushLine(lines, label, value) {
  const text = value == null ? '' : String(value).trim();
  if (text) lines.push(`${label}: ${text}`);
}

function paymentsTotal(order) {
  return (order?.payments || []).reduce((sum, payment) => sum + Number(payment?.amount || 0), 0);
}

function relatedNamed(value) {
  return Boolean(value && typeof value === 'object' && (value.name || value.number || value.first_name));
}

function fetchedItem(item) {
  return Boolean(item && typeof item === 'object' && (item.quantity != null || item.menu || item.item || item.name));
}

async function loadVoidOrRefundItems(itemRefs) {
  const loaded = [];
  for (const ref of Array.isArray(itemRefs) ? itemRefs : []) {
    const id = loadableId(ref, 'order_item');
    if (!id) continue;
    const item = await loadRecord(id, 'item', 'order_item');
    if (item) loaded.push(item);
  }
  return loaded;
}

function fetchedPayment(payment) {
  return Boolean(payment && typeof payment === 'object' && (payment.amount != null || relatedNamed(payment.payment_type)));
}

async function loadOrder(orderRef) {
  if (!orderRef) return null;
  if (typeof orderRef === 'object' && orderRef.invoice_number != null && Array.isArray(orderRef.items)) {
    const itemsReady = !(orderRef.items || []).some((item) => item && !fetchedItem(item));
    const paymentsReady = !(orderRef.payments || []).some((payment) => payment && !fetchedPayment(payment));
    const tableReady = orderRef.table == null || relatedNamed(orderRef.table);
    const typeReady = orderRef.order_type == null || relatedNamed(orderRef.order_type);
    if (itemsReady && paymentsReady && tableReady && typeReady) return orderRef;
  }
  const id = loadableId(orderRef, 'order');
  return loadRecord(id, 'items, items.item, payments, payments.payment_type, customer, table, order_type, cashier, user, floor', 'order');
}

async function loadInventoryItems(table, row) {
  if (Array.isArray(row?.items) && row.items.length && fetchedItem(row.items[0])) {
    return row.items;
  }
  if (table === 'stock_transfer') {
    return queryRows(
      'SELECT * FROM stock_transfer_item WHERE transfer = $id FETCH item',
      { id: row.id },
    );
  }
  if (table === 'production_batch') {
    const inputs = await queryRows(
      'SELECT * FROM production_batch_input WHERE batch = $id FETCH item',
      { id: row.id },
    );
    const outputs = await queryRows(
      'SELECT * FROM production_batch_output WHERE batch = $id FETCH item',
      { id: row.id },
    );
    return [
      ...inputs.map((line) => ({ ...line, name: `Input ${named(line.item) || itemName(line)}` })),
      ...outputs.map((line) => ({ ...line, name: `Output ${named(line.item) || itemName(line)}` })),
    ];
  }
  return Array.isArray(row?.items) ? row.items : [];
}

async function enrichEvent(event) {
  const eventName = String(event?.eventName || event?.table || '');
  const tableHint = String(event?.table || '').split(':')[0];
  const facts = {
    event: eventName,
    id: loadableId(event?.id, tableHint) || recordId(event?.id),
  };

  if (eventName === 'order_void' || eventName === 'order_refund') {
    const fetch = eventName === 'order_void'
      ? 'order, deleted_by, logged_in_user'
      : 'order, manager, logged_in_user';
    const raw = (await loadRecord(event.id, '', tableHint)) || event;
    const row = (await loadRecord(event.id, fetch, tableHint)) || raw;
    const order = await loadOrder(row.order || raw.order);
    const actor = eventName === 'order_void'
      ? personName(row.deleted_by) || personName(row.logged_in_user)
      : personName(row.manager) || personName(row.logged_in_user);
    const items = formatOrderItems(
      await loadVoidOrRefundItems(raw.items || row.items),
      raw.quantity ?? row.quantity,
    );
    Object.assign(facts, {
      invoice: invoiceLabel(order),
      order_status: order?.status || null,
      items,
      quantity: row.quantity ?? null,
      reason: row.reason || null,
      comments: row.comments || null,
      actor: actor || null,
      place: orderPlace(order),
      customer: named(order?.customer) || null,
      at: formatWhen(row.created_at),
    });
    return facts;
  }

  if (eventName === 'order_discount') {
    const row = (await loadRecord(event.id, 'order, discount, applied_by, approved_by, reason, order_items, order_items.item', tableHint)) || event;
    const order = await loadOrder(row.order);
    const detail = row.applied_rate != null ? `${row.applied_rate}%` : formatMoney(row.applied_amount);
    Object.assign(facts, {
      invoice: invoiceLabel(order),
      name: row.name || named(row.discount) || 'Discount',
      detail,
      applied_amount: row.applied_amount ?? null,
      applied_rate: row.applied_rate ?? null,
      reason: row.reason_text || named(row.reason) || null,
      actor: personName(row.applied_by) || personName(row.approved_by) || null,
      items: formatOrderItems(row.order_items),
      place: orderPlace(order),
      at: formatWhen(row.created_at),
    });
    return facts;
  }

  if (eventName === 'WhatsAppConversationStarted') {
    const row = (await loadRecord(event.id, 'customer', tableHint || 'whatsapp_conversation')) || event;
    Object.assign(facts, {
      name: row.customer_name || named(row.customer) || null,
      customer: named(row.customer) || row.customer_name || null,
      phone: row.phone != null ? String(row.phone) : null,
      message: row.last_preview || null,
      at: formatWhen(row.created_at),
    });
    return facts;
  }

  if (eventName === 'WhatsAppMessageReceived') {
    const row = (await loadRecord(event.id, 'conversation, conversation.customer', tableHint || 'whatsapp_message')) || event;
    const conversation = row.conversation && typeof row.conversation === 'object' ? row.conversation : null;
    Object.assign(facts, {
      name: conversation?.customer_name || named(conversation?.customer) || null,
      customer: named(conversation?.customer) || conversation?.customer_name || null,
      phone: conversation?.phone != null ? String(conversation.phone) : null,
      message: row.body || null,
      at: formatWhen(row.created_at),
    });
    return facts;
  }

  if (
    eventName === 'WhatsAppOrderAccepted'
    || eventName === 'WhatsAppOrderReady'
    || eventName === 'WhatsAppOrderOutForDelivery'
    || eventName === 'WhatsAppOrderCancelled'
  ) {
    const notice = (await loadRecord(event.id, 'order', tableHint || 'order_progress_notice')) || event.record || event;
    const order = await loadOrder(notice.order || event.record?.order);
    Object.assign(facts, {
      invoice: invoiceLabel(order),
      status: order?.status || null,
      items: formatOrderItems((order?.items || []).filter((item) => eventName === 'WhatsAppOrderCancelled' || !item?.deleted_at)),
      customer: named(order?.customer) || null,
      phone: notice.recipient || order?.customer?.phone || null,
      place: orderPlace(order),
      message: notice.body || null,
      at: formatWhen(notice.updated_at || notice.created_at || order?.updated_at),
    });
    return facts;
  }

  if (eventName === 'OrderCreated' || eventName === 'SaleCompleted' || eventName === 'InvoiceCreated' || eventName === 'OrderCancelled' || eventName === 'WhatsAppOrderPlaced') {
    const order = await loadOrder(event.record || event.id);
    Object.assign(facts, {
      invoice: invoiceLabel(order),
      status: order?.status || null,
      items: formatOrderItems((order?.items || []).filter((item) => eventName === 'OrderCancelled' || !item?.deleted_at)),
      total: formatMoney(paymentsTotal(order) || order?.tax_amount),
      collected: formatMoney(paymentsTotal(order)),
      tax: order?.tax_amount != null ? formatMoney(order.tax_amount) : '',
      discount: order?.discount_amount != null ? formatMoney(order.discount_amount) : '',
      customer: named(order?.customer) || null,
      cashier: personName(order?.cashier) || personName(order?.user) || null,
      place: orderPlace(order),
      phone: order?.customer && typeof order.customer === 'object' && order.customer.phone != null
        ? String(order.customer.phone)
        : null,
      at: formatWhen(order?.completed_at || order?.updated_at || order?.created_at),
    });
    return facts;
  }

  if (eventName === 'PaymentCompleted') {
    const loaded = await loadRecord(event.id, 'payment_type', tableHint || 'order_payment');
    const payment = loaded || event.record || event;
    let order = await loadOrder(payment.order || event.order || event.record?.order);
    if (!order) {
      const paymentId = loadableId(payment.id || event.id, 'order_payment');
      if (paymentId) {
        const matches = await queryRows(
          'SELECT * FROM order WHERE type::record($table, $raw) IN payments LIMIT 1 FETCH items, items.item, payments, payments.payment_type, customer, table, order_type, cashier, user, floor',
          { table: 'order_payment', raw: paymentId.split(':').slice(1).join(':') },
        );
        order = matches[0] || null;
      }
    }
    Object.assign(facts, {
      invoice: invoiceLabel(order),
      amount: formatMoney(payment.amount),
      payable: payment.payable != null ? formatMoney(payment.payable) : '',
      payment_type: named(payment.payment_type) || null,
      comments: payment.comments || null,
      customer: named(order?.customer) || null,
      place: orderPlace(order),
      at: formatWhen(order?.completed_at || order?.created_at),
    });
    return facts;
  }

  if (eventName === 'CustomerCreated') {
    const row = (await loadRecord(event.id, '', tableHint)) || event;
    Object.assign(facts, {
      name: row.name || null,
      phone: row.phone != null ? String(row.phone) : null,
      email: row.email || null,
      address: row.address || null,
      at: formatWhen(row.created_at),
    });
    return facts;
  }

  if (eventName === 'DayClosed') {
    const row = (await loadRecord(event.id, 'closed_by, opened_by, shift', tableHint)) || event;
    Object.assign(facts, {
      closed_by: personName(row.closed_by) || null,
      opened_by: personName(row.opened_by) || null,
      net_amount: row.net_amount != null ? formatMoney(row.net_amount) : '',
      total_cash: row.total_cash != null ? formatMoney(row.total_cash) : '',
      total_other_payments: row.total_other_payments != null ? formatMoney(row.total_other_payments) : '',
      expenses: row.expenses != null ? formatMoney(row.expenses) : '',
      opening_balance: row.opening_balance != null ? formatMoney(row.opening_balance) : '',
      closing_balance: row.closing_balance != null ? formatMoney(row.closing_balance) : '',
      notes: row.notes || null,
      variance_reason: row.variance_reason || null,
      at: formatWhen(row.closed_at || row.created_at),
    });
    return facts;
  }

  if (
    eventName === 'PurchaseReceived'
    || eventName === 'PurchaseReturned'
    || eventName === 'WasteRecorded'
    || eventName === 'InventoryIssued'
    || eventName === 'IssueReturned'
    || eventName === 'InventoryTransferred'
    || eventName === 'InventoryPosted'
    || eventName === 'InventoryReversed'
    || eventName === 'InventoryAdjusted'
    || eventName === 'InventoryDocumentAdjusted'
    || eventName === 'ProductionCompleted'
  ) {
    const table = String(event.table || '').split(':')[0];
    const fetchMap = {
      inventory_purchase: 'items, items.item, items.supplier, items.location, supplier, location, store, posted_by, created_by, voided_by',
      inventory_purchase_return: 'items, items.item, items.supplier, items.location, purchase, location, store, posted_by, created_by, voided_by',
      inventory_item_waste: 'items, items.item, items.location, location, posted_by, created_by, voided_by',
      inventory_issue: 'items, items.item, items.location, issued_to, kitchen, location, store, posted_by, created_by, voided_by',
      inventory_issue_return: 'items, items.item, items.location, issuance, kitchen, location, store, posted_by, created_by, voided_by',
      stock_transfer: 'from_location, to_location, from_store, to_store, from_kitchen, to_kitchen, posted_by, created_by, voided_by',
      inventory_adjustment: 'items, items.item, items.location, location, store, posted_by, created_by, voided_by',
      production_batch: 'recipe, location, store, created_by',
    };
    const row = (await loadRecord(event.id, fetchMap[table] || '', table || tableHint)) || event;
    const inventoryLines = await loadInventoryItems(table, row);
    const items = inventoryItemLines(inventoryLines);
    const lineSuppliers = [...new Set((inventoryLines || []).map((line) => named(line?.supplier)).filter(Boolean))];
    const lineLocations = [...new Set((inventoryLines || []).map((line) => named(line?.location)).filter(Boolean))];
    Object.assign(facts, {
      document: table.replace(/_/g, ' '),
      invoice: row.invoice_number != null ? String(row.invoice_number) : (row.batch_number || null),
      status: row.status || null,
      supplier: named(row.supplier) || lineSuppliers.join(', ') || null,
      location: named(row.location) || named(row.store) || lineLocations.join(', ') || null,
      from: named(row.from_location) || named(row.from_store) || named(row.from_kitchen) || null,
      to: named(row.to_location) || named(row.to_store) || named(row.to_kitchen) || null,
      kitchen: named(row.kitchen) || null,
      issued_to: personName(row.issued_to) || null,
      reason: row.reason || row.comments || row.notes || null,
      items,
      produced_qty: row.produced_qty ?? null,
      recipe: named(row.recipe) || null,
      input_cost: row.total_input_cost != null ? formatMoney(row.total_input_cost) : '',
      output_cost: row.total_output_cost != null ? formatMoney(row.total_output_cost) : '',
      actor: personName(row.voided_by) || personName(row.posted_by) || personName(row.created_by) || null,
      at: formatWhen(row.voided_at || row.posted_at || row.completed_at || row.created_at),
    });
    return facts;
  }

  if (eventName === 'StockCountCompleted') {
    const row = (await loadRecord(event.id, 'kitchen, location, verified_by, created_by', tableHint)) || event;
    const counts = await queryRows(
      'SELECT * FROM kitchen_stock_count WHERE reconciliation = $id FETCH item',
      { id: row.id },
    );
    Object.assign(facts, {
      kitchen: named(row.kitchen) || null,
      location: named(row.location) || null,
      business_date: row.business_date || null,
      items: counts.map((line) => `${line.quantity} x ${named(line.item) || 'Item'}`),
      actor: personName(row.verified_by) || personName(row.created_by) || null,
      notes: row.notes || null,
      at: formatWhen(row.verified_at || row.created_at),
    });
    return facts;
  }

  if (eventName === 'PayrollPosted') {
    const row = (await loadRecord(event.id, 'payroll_period, approved_by, generated_by', tableHint)) || event;
    const snapshots = await queryRows(
      'SELECT gross_pay, net_pay, deductions, bonuses, adjustments FROM payroll_snapshot WHERE payroll_run = $id',
      { id: row.id },
    );
    const totals = snapshots.reduce((acc, snap) => {
      acc.gross += Number(snap.gross_pay || 0);
      acc.net += Number(snap.net_pay || 0);
      acc.deductions += Number(snap.deductions || 0);
      acc.bonuses += Number(snap.bonuses || 0);
      acc.adjustments += Number(snap.adjustments || 0);
      return acc;
    }, { gross: 0, net: 0, deductions: 0, bonuses: 0, adjustments: 0 });
    const period = row.payroll_period;
    Object.assign(facts, {
      run_number: row.run_number ?? null,
      period: named(period) || null,
      period_start: period?.start_date ? formatWhen(period.start_date) : '',
      period_end: period?.end_date ? formatWhen(period.end_date) : '',
      employees: snapshots.length,
      gross: formatMoney(totals.gross),
      net: formatMoney(totals.net),
      deductions: formatMoney(totals.deductions),
      bonuses: formatMoney(totals.bonuses),
      actor: personName(row.approved_by) || personName(row.generated_by) || null,
      notes: row.notes || null,
      at: formatWhen(row.approved_at),
    });
    return facts;
  }

  if (eventName === 'JournalPosted' || eventName === 'JournalReversed') {
    const row = (await loadRecord(event.id, 'lines, lines.account, created_by', tableHint)) || event;
    const lines = (row.lines || []).filter(Boolean).map((line) => {
      const account = named(line.account) || 'Account';
      if (Number(line.debit)) return `${account} debit ${formatMoney(line.debit)}`;
      if (Number(line.credit)) return `${account} credit ${formatMoney(line.credit)}`;
      return account;
    });
    Object.assign(facts, {
      entry_number: row.entry_number ?? null,
      status: row.status || null,
      memo: row.memo || null,
      source: row.source_module || row.origin_module || row.origin_event || null,
      lines,
      actor: personName(row.created_by) || row.generated_by || null,
      at: formatWhen(row.updated_at || row.created_at || row.date),
    });
    return facts;
  }

  if (eventName === 'clock_in' || eventName === 'clock_out') {
    const row = (await loadRecord(event.id, 'employee, user', tableHint)) || event;
    Object.assign(facts, {
      employee: personName(row.employee) || personName(row.user) || null,
      clock_in: formatWhen(row.clock_in),
      clock_out: formatWhen(row.clock_out),
      duration_seconds: row.duration_seconds ?? null,
      late_minutes: row.late_minutes ?? null,
      at: formatWhen(eventName === 'clock_out' ? row.clock_out : row.clock_in),
    });
    return facts;
  }

  if (eventName === 'new_employee') {
    const row = (await loadRecord(event.id, 'department, position, manager, user', tableHint)) || event;
    Object.assign(facts, {
      name: personName(row) || null,
      employee_number: row.employee_number || null,
      department: named(row.department) || null,
      position: named(row.position) || null,
      manager: personName(row.manager) || null,
      employment_type: row.employment_type || null,
      hire_date: row.hire_date ? formatWhen(row.hire_date) : '',
      at: formatWhen(row.created_at || row.hire_date),
    });
    return facts;
  }

  const fallback = (await loadRecord(event.id, '', tableHint)) || event;
  Object.assign(facts, {
    reason: fallback.reason || null,
    at: formatWhen(fallback.created_at),
  });
  return facts;
}

function formatEventFacts(facts) {
  if (!facts) return '';
  const lines = [];
  const titleMap = {
    order_void: 'Order void',
    order_refund: 'Order refund',
    order_discount: 'Order discount',
    OrderCancelled: 'Order cancelled',
    OrderCreated: 'Order created',
    SaleCompleted: 'Sale completed',
    InvoiceCreated: 'Invoice created',
    PaymentCompleted: 'Payment completed',
    CustomerCreated: 'Customer created',
    DayClosed: 'Day closed',
    PurchaseReceived: 'Purchase received',
    PurchaseReturned: 'Purchase returned',
    WasteRecorded: 'Waste recorded',
    InventoryAdjusted: 'Inventory adjusted',
    InventoryDocumentAdjusted: 'Inventory document adjusted',
    InventoryIssued: 'Inventory issued',
    IssueReturned: 'Issue returned',
    InventoryTransferred: 'Inventory transferred',
    ProductionCompleted: 'Production completed',
    InventoryPosted: 'Inventory posted',
    InventoryReversed: 'Inventory reversed',
    StockCountCompleted: 'Stock count completed',
    PayrollPosted: 'Payroll posted',
    JournalPosted: 'Journal posted',
    JournalReversed: 'Journal reversed',
    clock_in: 'Clock in',
    clock_out: 'Clock out',
    new_employee: 'New employee',
    WhatsAppConversationStarted: 'WhatsApp conversation started',
    WhatsAppMessageReceived: 'WhatsApp message received',
    WhatsAppOrderPlaced: 'WhatsApp order placed',
    WhatsAppOrderAccepted: 'WhatsApp order accepted',
    WhatsAppOrderReady: 'WhatsApp order ready',
    WhatsAppOrderOutForDelivery: 'WhatsApp order out for delivery',
    WhatsAppOrderCancelled: 'WhatsApp order cancelled',
  };
  const title = titleMap[facts.event] || facts.event || 'Event';
  const headline = [title, facts.invoice ? `Invoice ${facts.invoice}` : '', facts.name || facts.employee || '']
    .filter(Boolean)
    .join(' — ');
  lines.push(headline);

  pushLine(lines, 'Items', Array.isArray(facts.items) ? facts.items.join(', ') : '');
  pushLine(lines, 'Quantity', facts.quantity);
  pushLine(lines, 'Reason', facts.reason);
  pushLine(lines, 'Message', facts.message);
  pushLine(lines, 'Comments', facts.comments);
  pushLine(lines, 'Discount', facts.detail || facts.discount);
  pushLine(lines, 'Amount', facts.amount || facts.applied_amount);
  pushLine(lines, 'Payment', facts.payment_type);
  pushLine(lines, 'Collected', facts.collected);
  pushLine(lines, 'Total', facts.total);
  pushLine(lines, 'Tax', facts.tax);
  pushLine(lines, 'Customer', facts.customer);
  pushLine(lines, 'Phone', facts.phone);
  pushLine(lines, 'Email', facts.email);
  pushLine(lines, 'Address', facts.address);
  pushLine(lines, 'Table', facts.place);
  pushLine(lines, 'Cashier', facts.cashier);
  pushLine(lines, 'Voided by', facts.event === 'order_void' ? facts.actor : '');
  pushLine(lines, 'Refunded by', facts.event === 'order_refund' ? facts.actor : '');
  pushLine(lines, 'By', ['order_void', 'order_refund'].includes(facts.event) ? '' : facts.actor);
  pushLine(lines, 'Status', facts.status || facts.order_status);
  pushLine(lines, 'Document', facts.document);
  pushLine(lines, 'Supplier', facts.supplier);
  pushLine(lines, 'Location', facts.location);
  pushLine(lines, 'From', facts.from);
  pushLine(lines, 'To', facts.to);
  pushLine(lines, 'Kitchen', facts.kitchen);
  pushLine(lines, 'Issued to', facts.issued_to);
  pushLine(lines, 'Recipe', facts.recipe);
  pushLine(lines, 'Produced qty', facts.produced_qty);
  pushLine(lines, 'Input cost', facts.input_cost);
  pushLine(lines, 'Output cost', facts.output_cost);
  pushLine(lines, 'Net', facts.net_amount || facts.net);
  pushLine(lines, 'Cash', facts.total_cash);
  pushLine(lines, 'Other payments', facts.total_other_payments);
  pushLine(lines, 'Expenses', facts.expenses);
  pushLine(lines, 'Opening', facts.opening_balance);
  pushLine(lines, 'Closing', facts.closing_balance);
  pushLine(lines, 'Variance', facts.variance_reason);
  pushLine(lines, 'Notes', facts.notes);
  pushLine(lines, 'Period', facts.period);
  pushLine(lines, 'Employees', facts.employees);
  pushLine(lines, 'Gross', facts.gross);
  pushLine(lines, 'Deductions', facts.deductions);
  pushLine(lines, 'Entry', facts.entry_number);
  pushLine(lines, 'Memo', facts.memo);
  pushLine(lines, 'Source', facts.source);
  pushLine(lines, 'Lines', Array.isArray(facts.lines) ? facts.lines.join(', ') : '');
  pushLine(lines, 'Clock in', facts.clock_in);
  pushLine(lines, 'Clock out', facts.clock_out);
  pushLine(lines, 'Employee no', facts.employee_number);
  pushLine(lines, 'Department', facts.department);
  pushLine(lines, 'Position', facts.position);
  pushLine(lines, 'Manager', facts.manager);
  pushLine(lines, 'When', facts.at);
  return lines.filter(Boolean).join('\n');
}

async function loadEventSummary(event) {
  const facts = await enrichEvent(event);
  return {
    facts,
    text: formatEventFacts(facts),
    json: JSON.stringify(facts, null, 2),
  };
}

async function expandSourceEvents(sourceConfig, row) {
  const stamp = rowStamp(row, sourceConfig);
  if (sourceConfig.expand === 'void') {
    const events = [{
      eventName: 'order_void',
      table: 'order_void',
      id: row.id,
      stamp,
      record: row,
    }];
    const order = await loadOrder(row.order);
    if (order?.status === 'Cancelled') {
      events.push({
        eventName: 'OrderCancelled',
        table: 'order',
        id: order.id,
        stamp,
        record: order,
      });
    }
    return events;
  }

  if (sourceConfig.expand === 'whatsapp_progress') {
    const eventName = WHATSAPP_PROGRESS_EVENTS[String(row.milestone || '')];
    if (!eventName) return [];
    return [{
      eventName,
      table: 'order_progress_notice',
      id: row.id,
      stamp,
      record: row,
    }];
  }

  if (sourceConfig.expand === 'paid') {
    const order = await loadOrder(row.id) || row;
    const events = [
      { eventName: 'SaleCompleted', table: 'order', id: order.id, stamp, record: order },
      { eventName: 'InvoiceCreated', table: 'order', id: order.id, stamp, record: order },
    ];
    for (const payment of order.payments || []) {
      const paymentId = loadableId(payment, 'order_payment');
      if (!paymentId) continue;
      events.push({
        eventName: 'PaymentCompleted',
        table: 'order_payment',
        id: paymentId,
        stamp,
        record: typeof payment === 'object' ? { ...payment, order } : { id: paymentId, order },
        order: loadableId(order.id, 'order') || order.id,
      });
    }
    return events;
  }

  return (sourceConfig.events || []).map((eventName) => ({
    eventName,
    table: sourceConfig.table,
    id: row.id,
    stamp,
    record: row,
  }));
}

async function loadNewSourceRows(sourceConfig, cursor, batchLimit) {
  assertIdent(sourceConfig.table, 'table');
  assertIdent(sourceConfig.timeField, 'time field');
  const db = await getClient();
  const timeFields = sourceConfig.timeFields || [sourceConfig.timeField];
  timeFields.forEach((field) => assertIdent(field, 'time field'));
  const timeClause = timeFields.length === 1
    ? `${timeFields[0]} >= $since AND ${timeFields[0]} != none`
    : `(${timeFields.map((field) => `(${field} != none AND ${field} >= $since)`).join(' OR ')})`;
  const where = [timeClause, sourceConfig.where].filter(Boolean).join(' AND ');
  const orderField = timeFields[0];
  const rows = rowsOf(await db.query(
    `SELECT * FROM ${sourceConfig.table}
     WHERE ${where}
     ORDER BY ${orderField} ASC
     LIMIT ${Number(batchLimit) || 100}`,
    { since: cursor.last_created_at },
  ));
  return rows
    .filter((row) => compareSourceCursor(row, cursor, sourceConfig) > 0)
    .slice(0, batchLimit);
}

module.exports = {
  EVENT_NAMES,
  EVENT_NAME_SET,
  EVENT_SOURCES,
  WHATSAPP_PROGRESS_EVENTS,
  rowStamp,
  compareSourceCursor,
  loadNewSourceRows,
  expandSourceEvents,
  enrichEvent,
  formatEventFacts,
  loadEventSummary,
  loadOrder,
};
