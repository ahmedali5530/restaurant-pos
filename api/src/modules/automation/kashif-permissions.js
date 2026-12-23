'use strict';

const { getUserModules } = require('../notifications/permissions');
const { recordId } = require('./helpers');

const READ_TOOL_PERMISSION_MODULES = {
  get_top_selling_dishes: 'reports.product_mix_summary',
  get_sales_summary: 'reports.sales_summary',
  get_product_mix: 'reports.product_mix_summary',
  get_unsold_products: 'reports.product_mix_summary',
  get_voids: 'reports.voids',
  get_tips: 'reports.tips',
  get_server_sales: 'reports.server_sales',
  get_current_session_sales: 'reports.server_sales',
  list_active_sessions: 'reports.sales_hourly_labour',
  get_tax_summary: 'reports.tax',
  get_discount_summary: 'reports.discount',
  get_coupon_summary: 'reports.coupon',
  get_weekly_sales: 'reports.sales_weekly',
  get_hourly_product_sales: 'reports.products_hourly',
  get_current_inventory: 'reports.current_inventory',
  get_inventory_movements: ['reports.purchase', 'reports.issue', 'reports.waste', 'inventory.adjustments', 'reports.current_inventory'],
  get_inventory_documents: [
    'reports.purchase',
    'reports.purchase_return',
    'reports.issue',
    'reports.issue_return',
    'reports.waste',
    'inventory.adjustments',
    'reports.current_inventory',
  ],
  get_consumption: 'reports.consumption',
  get_issuance: 'reports.sale_vs_inventory',
  get_waste_summary: 'reports.waste',
  get_sale_vs_consumption: 'reports.sale_vs_inventory',
  get_kitchen_reconciliation: 'reports.kitchen_reconciliation',
  get_purchase_orders: ['reports.purchase_order', 'inventory.purchase_orders'],
  list_suppliers: 'inventory.suppliers',
  list_inventory_locations: 'inventory.locations',
  get_expenses: 'reports.expense',
  get_activity_log: 'reports.activity',
  get_table_changefeed: 'reports.changefeed',
  get_cash_closing: 'reports.cash_closing',
  get_order_lifecycle: 'reports.order_life_cycle',
  get_orders: 'reports.order_life_cycle',
  get_order_detail: 'reports.order_life_cycle',
  get_time_series: 'reports.sales_summary',
  forecast_sales: 'reports.sales_summary',
  forecast_inventory: 'reports.current_inventory',
  forecast_inventory_need: 'reports.current_inventory',
  forecast_staff_need: 'reports.labor_forecast_dataset',
  compare_periods: 'reports.sales_summary',
  get_dashboard_snapshot: 'reports.sales_dashboard',
  render_chart: 'reports.ai',
  resolve_date_range: 'reports.ai',
  list_staff: 'reports.ai',
  list_categories: 'reports.ai',
  list_menu_items: ['admin.dishes', 'reports.product_mix_summary'],
  get_dish_recipe: ['admin.dishes', 'reports.product_mix_summary', 'reports.consumption'],
  list_inventory_items: 'reports.current_inventory',
  get_labor_dashboard_snapshot: 'reports.labor_dashboard',
  get_daily_labor_cost: 'reports.daily_labor_cost',
  get_labor_percent: 'reports.labor_percent',
  get_overtime_report: 'reports.overtime',
  get_attendance_report: 'reports.attendance',
  get_payroll_summary: 'reports.payroll_summary',
  get_scheduled_vs_actual: 'reports.scheduled_vs_actual',
  get_labor_trend: 'reports.labor_trend',
  get_ai_labor_datasets: 'reports.labor_dashboard',
  get_hourly_labor_vs_sales: 'reports.sales_hourly_labour',
  get_server_ticket_times: 'reports.server_sales',
  get_staff_accountability_metrics: 'reports.server_sales',
  get_menu_engineering_matrix: 'reports.product_mix_summary',
  get_menu_sales_trends: 'reports.product_mix_summary',
  estimate_price_change_impact: 'reports.product_mix_summary',
  get_void_and_cancel_summary: 'reports.voids',
  get_prep_times_by_order_type: 'reports.order_life_cycle',
  get_kitchen_station_delays: 'reports.order_life_cycle',
  get_cash_settlement_audit: 'reports.activity',
  get_trial_balance: 'accounts.trial_balance',
  get_balance_sheet: 'accounts.balance_sheet',
  get_profit_loss: 'accounts.profit_loss',
  get_cash_flow: 'accounts.cash_flow',
  get_general_ledger: 'accounts.general_ledger',
  get_journal_entries: 'accounts.journal_entries',
  get_account_statement: ['accounts.customer_statement', 'accounts.supplier_statement'],
  list_accounts: 'accounts.chart_of_accounts',
  list_floors: 'admin.floors',
  list_tables: 'admin.tables',
  get_table_detail: 'admin.tables',
  list_modifier_groups: 'admin.modifier_groups',
  list_kitchens: 'admin.kitchens',
  get_kitchen_detail: 'admin.kitchens',
  get_dish_detail: 'admin.dishes',
  list_dish_modifiers: 'admin.dishes',
  list_taxes: 'admin.taxes',
  list_discounts: 'admin.discounts',
  get_discount_detail: 'admin.discounts',
  list_order_types: 'admin.order_types',
  list_payment_types: 'admin.payment_types',
  list_extras: 'admin.extras',
  get_extra_detail: 'admin.extras',
  list_coupons: 'admin.coupons',
  get_coupon_detail: 'admin.coupons',
  list_menus: 'admin.menus',
  get_menu_items: 'admin.menus',
  list_workflows: 'admin.workflows',
  list_printers: 'admin.printers',
  get_printer_detail: 'admin.printers',
  get_print_settings: 'admin.print_settings',
  get_tip_distribution: 'admin.tips_definition',
  list_users: 'admin.users',
  list_roles: 'admin.roles',
  get_role_detail: 'admin.roles',
  list_shifts: 'admin.shifts',
  list_automation_rules: 'admin.automation_rules',
  get_automation_rule: 'admin.automation_rules',
  list_employees: 'hr.employees',
  get_employee_detail: 'hr.employees',
  list_departments: 'hr.departments',
  list_positions: 'hr.positions',
  list_cost_centers: 'hr.cost_centers',
  list_hr_leave_requests: 'hr.leave',
};

const WRITE_TOOL_PERMISSION_MODULES = {
  propose_create_dishes: 'admin.dishes.create',
  propose_update_dishes: 'admin.dishes.update',
  propose_delete_dishes: 'admin.dishes.delete',
  propose_create_categories: 'admin.categories.create',
  propose_update_categories: 'admin.categories.update',
  propose_create_tables: 'admin.tables.create',
  propose_update_tables: 'admin.tables.update',
  propose_create_dish_modifiers: 'admin.dishes.create',
  propose_update_dish_modifiers: 'admin.dishes.update',
  propose_create_dish_ingredients: 'admin.dishes.create',
  propose_update_dish_ingredients: 'admin.dishes.update',
  propose_create_inventory_items: 'inventory.items',
  propose_update_inventory_items: 'inventory.items',
  propose_create_scheduled_shifts: 'hr.scheduling',
  propose_update_scheduled_shifts: 'hr.scheduling',
  propose_create_floors: 'admin.floors.create',
  propose_update_floors: 'admin.floors.update',
  propose_create_taxes: 'admin.taxes.create',
  propose_update_taxes: 'admin.taxes.update',
  propose_create_order_types: 'admin.order_types.create',
  propose_update_order_types: 'admin.order_types.update',
  propose_create_payment_types: 'admin.payment_types.create',
  propose_update_payment_types: 'admin.payment_types.update',
  propose_create_discounts: 'admin.discounts.create',
  propose_update_discounts: 'admin.discounts.update',
  propose_create_employees: 'hr.employees',
  propose_update_employees: 'hr.employees',
  propose_create_departments: 'hr.departments',
  propose_update_departments: 'hr.departments',
  propose_create_modifier_groups: 'admin.modifier_groups.create',
  propose_update_modifier_groups: 'admin.modifier_groups.update',
  propose_create_kitchens: 'admin.kitchens.create',
  propose_update_kitchens: 'admin.kitchens.update',
  propose_delete_kitchens: 'admin.kitchens.delete',
  propose_create_extras: 'admin.extras.create',
  propose_update_extras: 'admin.extras.update',
  propose_import_smart_menu: 'admin.dishes.import',
  propose_create_coupons: 'admin.coupons.create',
  propose_update_coupons: 'admin.coupons.update',
  propose_create_menus: 'admin.menus.create',
  propose_update_menus: 'admin.menus.update',
  propose_create_workflows: 'admin.workflows.create',
  propose_update_workflows: 'admin.workflows.update',
  propose_create_printers: 'admin.printers.create',
  propose_update_printers: 'admin.printers.update',
  propose_update_print_settings: 'admin.print_settings.update',
  propose_create_users: 'admin.users.create',
  propose_update_users: 'admin.users.update',
  propose_create_roles: 'admin.roles.create',
  propose_update_roles: 'admin.roles.update',
  propose_create_shifts: 'admin.shifts.create',
  propose_update_shifts: 'admin.shifts.update',
  propose_update_tip_distribution: 'admin.tips_definition.update',
  propose_create_purchases: 'inventory.purchases',
  propose_create_wastes: 'inventory.wastes',
  propose_create_issues: 'inventory.issues',
  propose_create_adjustments: 'inventory.adjustments',
  propose_create_suppliers: 'inventory.suppliers',
  propose_update_suppliers: 'inventory.suppliers',
  propose_create_locations: 'inventory.locations',
  propose_update_locations: 'inventory.locations',
  propose_create_positions: 'hr.positions',
  propose_update_positions: 'hr.positions',
  propose_create_cost_centers: 'hr.cost_centers',
  propose_update_cost_centers: 'hr.cost_centers',
  propose_create_leave_requests: 'hr.leave',
  propose_create_attendance: 'hr.attendance',
  propose_update_attendance: 'hr.attendance',
  propose_create_accounts: 'accounts.chart_of_accounts',
  propose_update_accounts: 'accounts.chart_of_accounts',
  propose_create_journal_entries: 'accounts.journal_entries',
  propose_create_automation_rules: 'admin.automation_rules.create',
  propose_update_automation_rules: 'admin.automation_rules.update',
  propose_delete_automation_rules: 'admin.automation_rules.delete',
};

const WRITE_TOOL_ARGS = {
  propose_create_dishes: 'dishes',
  propose_update_dishes: 'dishes',
  propose_delete_dishes: 'dishes',
  propose_create_categories: 'categories',
  propose_update_categories: 'categories',
  propose_create_tables: 'tables',
  propose_update_tables: 'tables',
  propose_create_dish_modifiers: 'dish_modifiers',
  propose_update_dish_modifiers: 'dish_modifiers',
  propose_create_dish_ingredients: 'dish_ingredients',
  propose_update_dish_ingredients: 'dish_ingredients',
  propose_create_inventory_items: 'inventory_items',
  propose_update_inventory_items: 'inventory_items',
  propose_create_scheduled_shifts: 'scheduled_shifts',
  propose_update_scheduled_shifts: 'scheduled_shifts',
  propose_create_floors: 'floors',
  propose_update_floors: 'floors',
  propose_create_taxes: 'taxes',
  propose_update_taxes: 'taxes',
  propose_create_order_types: 'order_types',
  propose_update_order_types: 'order_types',
  propose_create_payment_types: 'payment_types',
  propose_update_payment_types: 'payment_types',
  propose_create_discounts: 'discounts',
  propose_update_discounts: 'discounts',
  propose_create_employees: 'employees',
  propose_update_employees: 'employees',
  propose_create_departments: 'departments',
  propose_update_departments: 'departments',
  propose_create_modifier_groups: 'modifier_groups',
  propose_update_modifier_groups: 'modifier_groups',
  propose_create_kitchens: 'kitchens',
  propose_update_kitchens: 'kitchens',
  propose_delete_kitchens: 'kitchens',
  propose_create_extras: 'extras',
  propose_update_extras: 'extras',
  propose_import_smart_menu: 'menu_records',
  propose_create_coupons: 'coupons',
  propose_update_coupons: 'coupons',
  propose_create_menus: 'menus',
  propose_update_menus: 'menus',
  propose_create_workflows: 'workflows',
  propose_update_workflows: 'workflows',
  propose_create_printers: 'printers',
  propose_update_printers: 'printers',
  propose_update_print_settings: 'print_settings',
  propose_create_users: 'users',
  propose_update_users: 'users',
  propose_create_roles: 'roles',
  propose_update_roles: 'roles',
  propose_create_shifts: 'shifts',
  propose_update_shifts: 'shifts',
  propose_update_tip_distribution: 'tip_distributions',
  propose_create_purchases: 'purchases',
  propose_create_wastes: 'wastes',
  propose_create_issues: 'issues',
  propose_create_adjustments: 'adjustments',
  propose_create_suppliers: 'suppliers',
  propose_update_suppliers: 'suppliers',
  propose_create_locations: 'locations',
  propose_update_locations: 'locations',
  propose_create_positions: 'positions',
  propose_update_positions: 'positions',
  propose_create_cost_centers: 'cost_centers',
  propose_update_cost_centers: 'cost_centers',
  propose_create_leave_requests: 'leave_requests',
  propose_create_attendance: 'attendance',
  propose_update_attendance: 'attendance',
  propose_create_accounts: 'accounts',
  propose_update_accounts: 'accounts',
  propose_create_journal_entries: 'journal_entries',
  propose_create_automation_rules: 'automation_rules',
  propose_update_automation_rules: 'automation_rules',
  propose_delete_automation_rules: 'automation_rules',
};

function hasReadModuleAccess(module, allowed) {
  if (allowed.includes(module) || allowed.includes('reports.ai') || allowed.includes('admin')) return true;
  const section = String(module || '').split('.')[0];
  if (section && allowed.includes(section)) return true;
  if (module.startsWith('admin.') || module.startsWith('hr.') || module.startsWith('reports.') || module.startsWith('accounts.') || module.startsWith('inventory.')) {
    return allowed.some((item) => (
      item === module
      || module.startsWith(`${item}.`)
      || item.startsWith(`${module}.`)
    ));
  }
  return false;
}

function getWritePermissionParentTab(module) {
  if (!module || !module.includes('.')) return null;
  const parts = module.split('.');
  if (parts.length < 3) return null;
  if (module.endsWith('.import') || module.endsWith('.delete')) return null;
  return parts.slice(0, -1).join('.');
}

function hasWritePermissionModule(module, allowed) {
  if (allowed.includes('admin') || allowed.includes(module)) return true;
  const parent = getWritePermissionParentTab(module);
  return parent != null && allowed.includes(parent);
}

function canUseReadTool(toolName, allowedModules) {
  const module = READ_TOOL_PERMISSION_MODULES[toolName];
  if (!module) return true;
  const modules = Array.isArray(module) ? module : [module];
  return modules.some((name) => hasReadModuleAccess(name, allowedModules));
}

function canUseWriteTool(toolName, allowedModules) {
  const module = WRITE_TOOL_PERMISSION_MODULES[toolName];
  if (!module) return false;
  return hasWritePermissionModule(module, allowedModules);
}

function canUseAutomationPrompt(modules) {
  return modules.includes('admin')
    || modules.includes('reports')
    || modules.includes('reports.ai')
    || modules.some((module) => String(module).startsWith('reports.'));
}

async function loadAuthorModules(createdBy) {
  const id = recordId(createdBy);
  if (!id) return [];
  return getUserModules(id);
}

module.exports = {
  READ_TOOL_PERMISSION_MODULES,
  WRITE_TOOL_PERMISSION_MODULES,
  WRITE_TOOL_ARGS,
  canUseReadTool,
  canUseWriteTool,
  canUseAutomationPrompt,
  loadAuthorModules,
};
