'use strict';

const { getClient } = require('../../lib/surreal-client');
const {
  rowsOf,
  recordId,
  todayRangeUtc,
  zonedMidnightUtc,
  zonedParts,
  appTimezone,
} = require('./helpers');
const {
  READ_TOOL_PERMISSION_MODULES,
  WRITE_TOOL_PERMISSION_MODULES,
  WRITE_TOOL_ARGS,
  canUseReadTool,
  canUseWriteTool,
} = require('./kashif-permissions');

const DATE_PROPS = {
  startDate: { type: 'string', description: 'Optional start datetime' },
  endDate: { type: 'string', description: 'Optional end datetime' },
  phrase: { type: 'string', description: 'Date phrase such as today, yesterday, this week, last 7 days' },
};

const SEARCH_PROPS = {
  search: { type: 'string' },
  query: { type: 'string' },
  name: { type: 'string' },
  id: { type: 'string' },
  limit: { type: 'number', default: 50 },
};

const LIST_TABLES = {
  list_staff: { table: 'user', fields: 'id, login, first_name, last_name, email, phone, whatsapp', where: 'deleted_at = none' },
  list_users: { table: 'user', fields: 'id, login, first_name, last_name, email, phone, whatsapp, user_role', where: 'deleted_at = none' },
  list_categories: { table: 'category', fields: 'id, name', where: 'deleted_at = none' },
  list_menu_items: { table: 'menu_item', fields: 'id, name, number, price, categories', where: 'deleted_at = none' },
  list_inventory_items: { table: 'inventory_item', fields: 'id, name, code, price, average_price, base_quantity', where: 'deleted_at = none' },
  list_floors: { table: 'floor', fields: 'id, name', where: 'deleted_at = none' },
  list_tables: { table: 'floor_table', fields: 'id, name, floor, seats', where: 'deleted_at = none' },
  list_modifier_groups: { table: 'modifier_group', fields: 'id, name', where: 'deleted_at = none' },
  list_kitchens: { table: 'kitchen', fields: 'id, name', where: 'deleted_at = none' },
  list_suppliers: { table: 'inventory_supplier', fields: 'id, name', where: 'deleted_at = none' },
  list_inventory_locations: { table: 'inventory_location', fields: 'id, name', where: 'deleted_at = none' },
  list_taxes: { table: 'tax', fields: 'id, name, rate', where: 'deleted_at = none' },
  list_discounts: { table: 'discount', fields: 'id, name, rate, amount', where: 'deleted_at = none' },
  list_order_types: { table: 'order_type', fields: 'id, name', where: 'deleted_at = none' },
  list_payment_types: { table: 'payment_type', fields: 'id, name', where: 'deleted_at = none' },
  list_extras: { table: 'extra', fields: 'id, name, price', where: 'deleted_at = none' },
  list_coupons: { table: 'coupon', fields: 'id, name, code', where: 'deleted_at = none' },
  list_menus: { table: 'menu', fields: 'id, name', where: 'deleted_at = none' },
  list_workflows: { table: 'workflow', fields: 'id, name', where: 'deleted_at = none' },
  list_printers: { table: 'printer', fields: 'id, name, type', where: 'deleted_at = none' },
  list_roles: { table: 'user_role', fields: 'id, name', where: 'deleted_at = none' },
  list_shifts: { table: 'shift', fields: 'id, name', where: 'deleted_at = none' },
  list_automation_rules: { table: 'automation_rule', fields: 'id, name, enabled, trigger_type, action, channels, schedule_time, event_name, live_kind, live_threshold, live_window_minutes, prompt', where: 'deleted_at = none' },
  list_employees: { table: 'employee', fields: 'id, first_name, last_name, department, position', where: 'deleted_at = none' },
  list_departments: { table: 'department', fields: 'id, name', where: 'deleted_at = none' },
  list_positions: { table: 'position', fields: 'id, name', where: 'deleted_at = none' },
  list_cost_centers: { table: 'cost_center', fields: 'id, name', where: 'deleted_at = none' },
  list_hr_leave_requests: { table: 'leave_request', fields: 'id, employee, status, start_date, end_date', where: 'deleted_at = none' },
  list_accounts: { table: 'account', fields: 'id, name, code, type', where: 'deleted_at = none' },
  list_active_sessions: { table: 'time_entry', fields: 'id, user, clock_in, clock_out', where: 'clock_out = none' },
};

const DETAIL_TABLES = {
  get_table_detail: { table: 'floor_table' },
  get_kitchen_detail: { table: 'kitchen' },
  get_dish_detail: { table: 'menu_item' },
  get_discount_detail: { table: 'discount' },
  get_extra_detail: { table: 'extra' },
  get_coupon_detail: { table: 'coupon' },
  get_printer_detail: { table: 'printer' },
  get_role_detail: { table: 'user_role' },
  get_automation_rule: { table: 'automation_rule' },
  get_employee_detail: { table: 'employee' },
  get_order_detail: { table: 'order' },
};

function tool(name, description, properties = DATE_PROPS, required) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        properties,
        ...(required ? { required } : {}),
      },
    },
  };
}

function readToolDefinitions() {
  const defs = Object.keys(READ_TOOL_PERMISSION_MODULES).map((name) => {
    if (name === 'resolve_date_range') {
      return tool(name, 'Convert a date phrase into start and end datetimes.', {
        phrase: { type: 'string', description: 'Date phrase such as today, yesterday, this week' },
      }, ['phrase']);
    }
    if (name.startsWith('list_') || name.startsWith('get_') && DETAIL_TABLES[name]) {
      return tool(name, `${name.replace(/_/g, ' ')}. Rows include id.`, SEARCH_PROPS);
    }
    if (LIST_TABLES[name]) {
      return tool(name, `${name.replace(/_/g, ' ')}. Rows include id.`, SEARCH_PROPS);
    }
    return tool(name, `Read restaurant data for ${name.replace(/_/g, ' ')}.`, { ...DATE_PROPS, ...SEARCH_PROPS });
  });
  return defs;
}

function writeToolDefinitions(allowedModules) {
  return Object.keys(WRITE_TOOL_PERMISSION_MODULES)
    .filter((name) => canUseWriteTool(name, allowedModules))
    .map((name) => {
      const recordsArgKey = WRITE_TOOL_ARGS[name] || 'records';
      return {
        type: 'function',
        function: {
          name,
          description: `${name.replace(/_/g, ' ')}. This does not save anything; it only prepares a proposal for a manager to confirm.`,
          parameters: {
            type: 'object',
            properties: {
              [recordsArgKey]: {
                type: 'array',
                items: { type: 'object', additionalProperties: true },
              },
            },
            required: [recordsArgKey],
          },
        },
      };
    });
}

function filterReadTools(allowedModules) {
  return readToolDefinitions().filter((item) => canUseReadTool(item.function.name, allowedModules));
}

function compact(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function parseDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolveRange(args = {}) {
  const start = parseDate(args.startDate || args.start);
  const end = parseDate(args.endDate || args.end);
  if (start && end) return { start, end, phrase: args.phrase || null };

  const phrase = String(args.phrase || 'today').trim().toLowerCase();
  const now = new Date();
  const parts = zonedParts(now);
  const today = todayRangeUtc(now);

  if (phrase === 'yesterday') {
    const y = addDays(today.start, -1);
    const range = todayRangeUtc(y);
    return { start: range.start, end: range.end, phrase };
  }
  if (phrase === 'this week' || phrase === 'week') {
    const weekdayIndex = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 }[parts.weekday] || 0;
    const startDay = addDays(today.start, -weekdayIndex);
    return { start: startDay, end: today.end, phrase };
  }
  if (phrase === 'last week') {
    const weekdayIndex = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 }[parts.weekday] || 0;
    const thisWeekStart = addDays(today.start, -weekdayIndex);
    return { start: addDays(thisWeekStart, -7), end: thisWeekStart, phrase };
  }
  if (phrase === 'this month' || phrase === 'month') {
    const start = zonedMidnightUtc(parts.year, parts.month, 1, appTimezone());
    return { start, end: today.end, phrase };
  }
  if (phrase === 'last month') {
    const month = parts.month === 1 ? 12 : parts.month - 1;
    const year = parts.month === 1 ? parts.year - 1 : parts.year;
    const start = zonedMidnightUtc(year, month, 1, appTimezone());
    const end = zonedMidnightUtc(parts.year, parts.month, 1, appTimezone());
    return { start, end, phrase };
  }
  const lastDays = phrase.match(/^last\s+(\d+)\s+days?$/);
  if (lastDays) {
    const days = Math.max(1, Number(lastDays[1]) || 7);
    return { start: addDays(today.start, -(days - 1)), end: today.end, phrase };
  }
  return { start: today.start, end: today.end, phrase: phrase || 'today' };
}

function itemRevenue(item) {
  return Number(item?.price || 0) * Number(item?.quantity || 0);
}

function itemName(item) {
  if (item?.menu) return String(item.menu);
  if (item?.item && typeof item.item === 'object' && item.item.name) return String(item.item.name);
  return 'Dish';
}

async function query(sql, params) {
  const db = await getClient();
  return rowsOf(await db.query(sql, params));
}

async function listRows(spec, args = {}) {
  const limit = Math.min(Math.max(Number(args.limit) || 50, 1), 200);
  const search = String(args.search || args.query || args.name || '').trim().toLowerCase();
  const rows = await query(
    `SELECT ${spec.fields || '*'} FROM ${spec.table}${spec.where ? ` WHERE ${spec.where}` : ''} LIMIT ${limit * 3}`,
  );
  const filtered = search
    ? rows.filter((row) => compact(row).toLowerCase().includes(search))
    : rows;
  return filtered.slice(0, limit).map((row) => ({ ...row, id: recordId(row.id) }));
}

async function detailRow(table, args = {}) {
  const id = String(args.id || '').trim();
  if (id) {
    const raw = id.includes(':') ? id.split(':').slice(1).join(':') : id;
    const rows = await query(
      `SELECT * FROM ${table} WHERE id = type::record('${table}', $raw) LIMIT 1`,
      { raw },
    );
    const row = rows[0];
    if (!row) return { error: 'Record not found' };
    return { ...row, id: recordId(row.id) };
  }
  const spec = { table, fields: '*', where: table === 'order' ? undefined : 'deleted_at = none' };
  const rows = await listRows(spec, args);
  return rows[0] || { error: 'Record not found' };
}

async function loadPaidOrders(range) {
  return query(
    `SELECT id, status, discount_amount, payments, items, created_at, user, order_type
     FROM order
     WHERE status = 'Paid' AND created_at >= $start AND created_at < $end AND deleted_at = none
     FETCH payments, items, items.item, user, order_type`,
    { start: range.start, end: range.end },
  );
}

function summarizeOrders(orders) {
  let collected = 0;
  let netSales = 0;
  let orderDiscounts = 0;
  let tax = 0;
  const dishTotals = new Map();
  for (const order of orders) {
    orderDiscounts += Number(order.discount_amount || 0);
    for (const payment of order.payments || []) {
      collected += Number(payment?.amount || 0);
    }
    for (const item of order.items || []) {
      if (!item || item.deleted_at) continue;
      const revenue = itemRevenue(item);
      netSales += revenue;
      const name = itemName(item);
      const current = dishTotals.get(name) || { name, quantity: 0, revenue: 0 };
      current.quantity += Number(item.quantity || 0);
      current.revenue += revenue;
      dishTotals.set(name, current);
    }
    for (const row of order.taxes || []) {
      tax += Number(row?.amount || 0);
    }
  }
  netSales = Math.max(0, netSales - orderDiscounts);
  return {
    orderCount: orders.length,
    collected,
    netSales,
    discounts: orderDiscounts,
    tax,
    dishes: [...dishTotals.values()].sort((a, b) => b.revenue - a.revenue),
  };
}

async function salesSummary(args) {
  const range = resolveRange(args);
  const orders = await loadPaidOrders(range);
  const summary = summarizeOrders(orders);
  return {
    range: { start: range.start, end: range.end, phrase: range.phrase },
    orderCount: summary.orderCount,
    netSales: summary.netSales,
    collected: summary.collected,
    discounts: summary.discounts,
    topDishes: summary.dishes.slice(0, 10),
  };
}

async function executeReadTool(name, args = {}) {
  if (name === 'resolve_date_range') {
    const range = resolveRange(args);
    return {
      phrase: range.phrase,
      startDate: range.start.toISOString(),
      endDate: range.end.toISOString(),
    };
  }

  if (LIST_TABLES[name]) {
    return listRows(LIST_TABLES[name], args);
  }
  if (DETAIL_TABLES[name]) {
    return detailRow(DETAIL_TABLES[name].table, args);
  }

  const range = resolveRange(args);
  const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 100);

  if (name === 'get_dashboard_snapshot' || name === 'get_sales_summary' || name === 'get_weekly_sales' || name === 'compare_periods' || name === 'get_time_series' || name === 'forecast_sales') {
    const summary = await salesSummary(args);
    if (name === 'compare_periods') {
      const span = range.end.getTime() - range.start.getTime();
      const prev = { start: new Date(range.start.getTime() - span), end: range.start };
      const previous = summarizeOrders(await loadPaidOrders(prev));
      return { current: summary, previous: { netSales: previous.netSales, collected: previous.collected, orderCount: previous.orderCount } };
    }
    return summary;
  }

  if (name === 'get_top_selling_dishes' || name === 'get_product_mix' || name === 'get_menu_engineering_matrix' || name === 'get_menu_sales_trends' || name === 'estimate_price_change_impact' || name === 'get_hourly_product_sales') {
    const summary = await salesSummary(args);
    const sortBy = String(args.sortBy || 'revenue');
    const dishes = [...summary.topDishes].sort((a, b) => (sortBy === 'quantity' ? b.quantity - a.quantity : b.revenue - a.revenue));
    return { range: summary.range, dishes: dishes.slice(0, limit) };
  }

  if (name === 'get_unsold_products') {
    const summary = await salesSummary(args);
    const sold = new Set(summary.topDishes.map((dish) => dish.name.toLowerCase()));
    const menu = await listRows(LIST_TABLES.list_menu_items, { limit: 200 });
    return menu.filter((item) => !sold.has(String(item.name || '').toLowerCase())).slice(0, limit);
  }

  if (name === 'get_voids' || name === 'get_void_and_cancel_summary') {
    return query(
      `SELECT id, reason, quantity, created_at FROM order_void WHERE created_at >= $start AND created_at < $end LIMIT ${limit}`,
      { start: range.start, end: range.end },
    );
  }

  if (name === 'get_discount_summary') {
    const rows = await query(
      `SELECT id, name, applied_amount, applied_rate, created_at FROM order_discount WHERE created_at >= $start AND created_at < $end AND removed_at = none LIMIT ${limit}`,
      { start: range.start, end: range.end },
    );
    const total = rows.reduce((sum, row) => sum + Number(row.applied_amount || 0), 0);
    return { total, rows };
  }

  if (name === 'get_coupon_summary') {
    return query(
      `SELECT * FROM coupon_redemption WHERE created_at >= $start AND created_at < $end LIMIT ${limit}`,
      { start: range.start, end: range.end },
    );
  }

  if (name === 'get_tax_summary') {
    const orders = await loadPaidOrders(range);
    return { orderCount: orders.length, taxes: orders.flatMap((order) => order.taxes || []).slice(0, limit) };
  }

  if (name === 'get_tips' || name === 'get_tip_distribution') {
    return query(`SELECT * FROM tip_distribution LIMIT ${limit}`);
  }

  if (name === 'get_orders' || name === 'get_order_lifecycle' || name === 'get_current_session_sales' || name === 'get_server_sales' || name === 'get_server_ticket_times' || name === 'get_staff_accountability_metrics' || name === 'get_prep_times_by_order_type' || name === 'get_kitchen_station_delays') {
    const rows = await query(
      `SELECT id, status, created_at, user, order_type, discount_amount FROM order
       WHERE created_at >= $start AND created_at < $end AND deleted_at = none
       LIMIT ${limit} FETCH user, order_type`,
      { start: range.start, end: range.end },
    );
    return rows.map((row) => ({ ...row, id: recordId(row.id) }));
  }

  if (name === 'get_current_inventory' || name === 'forecast_inventory' || name === 'forecast_inventory_need' || name === 'list_inventory_items') {
    return listRows(LIST_TABLES.list_inventory_items, { ...args, limit });
  }

  if (name === 'get_inventory_movements') {
    return query(
      `SELECT id, item, quantity_change, created_at FROM inventory_ledger
       WHERE created_at >= $start AND created_at < $end LIMIT ${limit}`,
      { start: range.start, end: range.end },
    );
  }

  if (name === 'get_inventory_documents' || name === 'get_purchase_orders') {
    const purchases = await query(`SELECT id, created_at FROM inventory_purchase ORDER BY created_at DESC LIMIT ${limit}`);
    const orders = await query(`SELECT id, status, created_at FROM inventory_purchase_order ORDER BY created_at DESC LIMIT ${limit}`);
    return { purchases, purchaseOrders: orders };
  }

  if (name === 'get_consumption' || name === 'get_issuance' || name === 'get_sale_vs_consumption') {
    const issues = await query(`SELECT id, created_at FROM inventory_issue ORDER BY created_at DESC LIMIT ${limit}`);
    return { issues };
  }

  if (name === 'get_waste_summary') {
    return query(`SELECT id, created_at FROM inventory_item_waste ORDER BY created_at DESC LIMIT ${limit}`);
  }

  if (name === 'get_kitchen_reconciliation') {
    return query(`SELECT * FROM kitchen_reconciliation ORDER BY created_at DESC LIMIT ${limit}`);
  }

  if (name === 'get_expenses') {
    return query(`SELECT * FROM inventory_purchase ORDER BY created_at DESC LIMIT ${limit}`);
  }

  if (name === 'get_activity_log' || name === 'get_cash_settlement_audit') {
    return query(`SELECT * FROM tracking ORDER BY created_at DESC LIMIT ${limit}`);
  }

  if (name === 'get_table_changefeed') {
    return { note: 'Changefeed lookup is not available on the unattended worker. Use activity or order tools.' };
  }

  if (name === 'get_cash_closing') {
    return query(`SELECT * FROM day_closing ORDER BY created_at DESC LIMIT ${limit}`);
  }

  if (name === 'get_dish_recipe') {
    return detailRow('menu_item', args);
  }

  if (name === 'list_dish_modifiers') {
    return query(`SELECT * FROM menu_item_modifier_group LIMIT ${limit}`);
  }

  if (name === 'get_menu_items') {
    return query(`SELECT * FROM menu_menu_item LIMIT ${limit}`);
  }

  if (name === 'get_print_settings') {
    return query(`SELECT * FROM setting WHERE key CONTAINS 'print' LIMIT ${limit}`);
  }

  if (
    name.startsWith('get_labor')
    || name.startsWith('get_daily_labor')
    || name.startsWith('get_overtime')
    || name.startsWith('get_attendance')
    || name.startsWith('get_payroll')
    || name.startsWith('get_scheduled')
    || name === 'get_ai_labor_datasets'
    || name === 'get_hourly_labor_vs_sales'
    || name === 'forecast_staff_need'
  ) {
    const entries = await query(
      `SELECT * FROM time_entry WHERE clock_in >= $start AND clock_in < $end LIMIT ${limit}`,
      { start: range.start, end: range.end },
    );
    const schedules = await query(`SELECT * FROM scheduled_shift LIMIT ${limit}`);
    return { timeEntries: entries, scheduledShifts: schedules };
  }

  if (
    name === 'get_trial_balance'
    || name === 'get_balance_sheet'
    || name === 'get_profit_loss'
    || name === 'get_cash_flow'
    || name === 'get_general_ledger'
    || name === 'get_journal_entries'
    || name === 'get_account_statement'
  ) {
    const accounts = await listRows(LIST_TABLES.list_accounts, { limit });
    const journals = await query(`SELECT * FROM account_journal_entry ORDER BY created_at DESC LIMIT ${limit}`);
    return { accounts, journals };
  }

  if (name === 'render_chart') {
    return { accepted: true, chart: args };
  }

  if (READ_TOOL_PERMISSION_MODULES[name]) {
    return salesSummary(args);
  }

  return { error: `Unknown tool: ${name}` };
}

function isWriteTool(name) {
  return Boolean(WRITE_TOOL_PERMISSION_MODULES[name]);
}

async function executeTool(name, args, { allowedModules, includeWrite }) {
  if (isWriteTool(name)) {
    if (!includeWrite) {
      const err = new Error('Custom automation prompts are read-only and cannot propose changes');
      err.code = 'WRITE_BLOCKED';
      throw err;
    }
    if (!canUseWriteTool(name, allowedModules)) {
      return compact({ error: `Permission denied for ${name}` });
    }
    return { proposal: { toolName: name, args: args || {} } };
  }
  if (!canUseReadTool(name, allowedModules)) {
    return compact({ error: `Permission denied for ${name}` });
  }
  const result = await executeReadTool(name, args || {});
  return compact(result);
}

module.exports = {
  readToolDefinitions,
  writeToolDefinitions,
  filterReadTools,
  executeReadTool,
  executeTool,
  isWriteTool,
  resolveRange,
};
