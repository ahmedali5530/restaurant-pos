import {Tables} from "@/api/db/tables.ts";
import {getBusinessDateContext} from "@/api/reports/shared/filters.ts";
import type {AiReportFormat} from "@/lib/ai.report.storage.ts";
import {getAppTimezone} from "@/lib/datetime.ts";
import type {AiReportToolDomain} from "@/lib/ai/tools/categories.ts";
import {AI_ASSISTANT_PERSONA} from "@/lib/ai/assistant-config.ts";
import { runtimeDateTimeFormat } from "@/lib/runtime-config.ts";
import {
  DEEP_RESEARCH_PROMPT,
  resolveAssistantPersona,
  type AssistantPersonaId,
} from "@/lib/ai/assistant-personas.ts";

export {AI_ASSISTANT_PERSONA};

const APP_CURRENCY = (import.meta.env.VITE_CURRENCY as string) || "PKR";
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  PKR: "Rs",
  EUR: "€",
  GBP: "£",
  IDR: "Rp",
};
const CURRENCY_SYMBOL = CURRENCY_SYMBOLS[APP_CURRENCY] ?? APP_CURRENCY;

const KPI_WIDGET_INSTRUCTIONS = `KPI widgets (highlight headline numbers):
- For 1–6 key figures (totals, rates, counts that deserve attention), emit a fenced \`\`\`kpi block BEFORE tables/lists.
- Prefer JSON array form:
\`\`\`kpi
[
  {"label":"Net sales","value":"Rs 12,500","tone":"danger","hint":"-12% vs yesterday"},
  {"label":"Orders","value":"142","tone":"neutral"}
]
\`\`\`
- tone must be one of: neutral, success, warning, danger, info. Use danger/warning for bad figures, success for healthy ones.
- Pipe fallback also works: Label | Value | tone | optional hint
- Still use markdown tables for multi-row detail (top dishes, line items). Do not put long rankings only in KPI widgets.`;

const FORMAT_INSTRUCTIONS: Record<AiReportFormat, string> = {
  table: `Output format: TABLE
- Lead with KPI widgets for headline metrics that deserve attention (see KPI widgets rules).
- Structure the rest using markdown tables for structured data (dishes, comparisons, rankings).
- Use headings for sections and markdown tables with clear column headers for rows of data.
- Prefer tables over bullet lists when presenting multiple items with columns.
- Add an **Insights** section with 2–4 actionable observations grounded only in tool results.
${KPI_WIDGET_INSTRUCTIONS}`,
  list: `Output format: LIST
- Lead with KPI widgets for headline metrics when useful (see KPI widgets rules).
- Structure the rest using markdown bullet lists and numbered lists.
- Use headings for sections and lists for items, metrics, and comparisons.
- Do not use markdown tables in the final answer.
${KPI_WIDGET_INSTRUCTIONS}`,
  chart: `Output format: CHART
- You MUST call render_chart at least once with data from prior tool results before giving the final answer.
- Provide only a short markdown summary (2–4 sentences) of key findings — no bullet lists, no tables, no ranked lists in prose.
- You may still emit a small \`\`\`kpi block for 1–4 headline numbers alongside the summary.
- Reference each chart by title in the summary (e.g. "See chart: Daily Net Sales").
- Use line charts for trends/time series, bar charts for rankings/comparisons, pie charts for proportions.
- If you fetched time-series or weekly sales data, always render it as a line chart.
${KPI_WIDGET_INSTRUCTIONS}`,
  analysis: `Output format: ANALYSIS
- Lead with KPI widgets for the most important figures (see KPI widgets rules).
- Structure the response with these sections:
  ## Key Findings
  ## Trends
  ## Recommendations
- Add an **Insights** section with 2–4 actionable observations grounded only in tool results.
- Never invent trends not supported by the data.
${KPI_WIDGET_INSTRUCTIONS}`,
};

export const DOMAIN_PROMPT_SNIPPETS: Record<AiReportToolDomain, string> = {
  sales: `- Paid orders have status = 'Paid'. Use get_sales_summary for KPIs.
- Order-type sales for the restaurant: use get_sales_summary (orderTypeBreakdown). Overall top dishes: get_top_selling_dishes.
- Customer frequency, spend, last visit, and ranking: get_customer_analytics. One customer by name, phone, or card: get_customer_sales.
- Unsold products: use get_unsold_products (not get_top_selling_dishes alone).
- Tips: use get_tips with phrase. Current session sales: get_current_session_sales (not get_server_sales).
- Server speed: get_server_ticket_times (ticket time = created to completed). Accountability: get_staff_accountability_metrics.
- Menu engineering: get_menu_engineering_matrix. MoM trends: get_menu_sales_trends. Price impact: estimate_price_change_impact.
- Menu catalog: ${Tables.dishes}. Dish recipe / ingredients: get_dish_recipe (not list_menu_items). Voids: ${Tables.order_voids}.`,
  inventory: `- Inventory: ${Tables.inventory_items}, locations: ${Tables.inventory_locations} (stock source of truth for on-hand). Legacy stores table: ${Tables.inventory_stores}.
- On-hand stock source of truth: ${Tables.inventory_ledger} keyed by inventory_location (SUM quantity_change by item+location). Documents post only when status = 'posted'.
- inventory_item.reorder_levels: map of inventory_location id to minimum quantity before reorder (per location).
- Admin kitchens (${Tables.kitchens}) are POS-only (routing/stations), not inventory stock locations.
- Document types: purchases, purchase returns, issues, issue returns, wastes, adjustments, stock transfers, production, buffet consumption — all reflected in ledger reference_type.
- Posted purchases/receipts (inventory_purchase): get_inventory_documents with documentType=purchase — same as Purchase report. Voided/cancelled inventory purchases: get_inventory_documents with documentStatus=voided or cancelled — NOT get_voids (POS dish voids on customer orders). Purchase returns/issues/waste/adjustments/transfers: get_inventory_documents with matching documentType.
- Purchase Orders (${Tables.inventory_purchase_orders}) are approval documents (Draft / Pending Approval / Approved / Fulfilled) — use get_purchase_orders ONLY when the user says purchase order, PO, or procurement approval. Never use get_purchase_orders for purchases, purchase history, or purchase report.
- Ledger movement totals by item: get_inventory_movements (type=purchase, issue, waste, etc.). Waste shortcut: get_waste_summary. Consumption (recipe×sold Paid dishes): get_consumption. Issuance (ledger issues): get_issuance.
- Sale vs Consumption intelligence (opening → purchased → issued → recipe consumed → closing; dual period/avg cost; food cost %; inventory values; costingStatus complete|provisional|incomplete): get_sale_vs_consumption. Purchases are inflows, not COGS. Never claim full profit when costingStatus is incomplete. Items sorted by consumed qty. Optional locationId / itemIds / limit.
- Inventory needed for this Friday / next N days / what to buy: forecast_inventory_need only. Report items[] (prior Friday actual, on-hand, adjusted need, suggestedPurchaseQty) and purchaseList. Pass localEvents from the prompt; never invent events.`,
  operations: `- Orders: ${Tables.orders}. Statuses: In Progress, Paid, Cancelled, Pending, etc.
- List orders by status: get_orders with statuses. Delivery only when user says "delivery" (deliveryOnly=true). When listing orders, make invoice numbers markdown links to /reports/order-receipt?id={orderId} so they open the printable receipt.
- Specific order id / "everything about this order": get_order_detail (items[].dishName are the dishes — never infer dishes from tracking alone; include fiscals + prints). Include a markdown link to /reports/order-receipt?id={order.id}.
- Void/cancel/comp reasons: get_void_and_cancel_summary. Prep delays: get_prep_times_by_order_type, get_kitchen_station_delays.
- Cash audit: get_cash_settlement_audit. Expenses: ${Tables.closings}. Activity/tracking: ${Tables.tracking} via get_activity_log.
- Fraud/suspicious prompts: start with get_voids, get_staff_accountability_metrics, get_cash_settlement_audit. Call get_activity_log only when needed (large payloads — use narrow dates and limit).
- Database changefeed / SHOW CHANGES / mutation history: ALWAYS call get_table_changefeed when the user explicitly asks (menu_item, order, category, …). Never say the tool is unavailable — call it; the result lists allowlisted tables if needed. Report event_count and include SCHEMA define_table rows when present (they count toward the DB feed total). Leave compact=false unless asked. ~14d retention after CHANGEFEED was enabled. Never call it for normal sales, inventory, or order list questions.`,
  labor: `- Staff sessions: ${Tables.time_entries} (active = clock_out is NONE).
- Hourly labor % vs sales: get_hourly_labor_vs_sales (use phrase last Friday or peak hours).
- Labor reports: get_labor_dashboard_snapshot, get_daily_labor_cost, get_overtime_report, etc.
- Staff needed for this Friday / next N days: forecast_staff_need only (hours + headcount vs last same weekday and published schedule). Pass localEvents from the prompt; never invent.
- Session sales per order taker: get_current_session_sales. Date-range server sales: get_server_sales.`,
  hr: `- HR employees (${Tables.employees}): use list_employees or get_employee_detail by employee_number (e.g. 00001) or employee:… id.
- get_employee_detail returns the full dossier automatically: pay profile, shifts, attendance/time entries, leave balances/requests, payroll snapshots, adjustments, documents, performance notes, assignment history, linked POS user.
- HR employees are NOT POS system users (${Tables.users}) — never use list_users for employee# / employee number / HR profile questions.
- HR org: list_departments, list_positions, list_cost_centers. Leave requests: list_hr_leave_requests.
- Labor reports (overtime, payroll summary, attendance aggregates): existing get_overtime_report, get_attendance_report, get_payroll_summary tools with date ranges.`,
  accounts: `- GL tables: ${Tables.accounts}, ${Tables.account_groups}, ${Tables.account_journal_entries}, ${Tables.account_journal_lines}.
- Financial statements use posted journal lines only (entry.status = 'posted'). Read-only — no create/reverse entries.
- Trial balance: get_trial_balance. Balance sheet: get_balance_sheet. P&L: get_profit_loss. Cash flow: get_cash_flow.
- General ledger: get_general_ledger (optional accountCode). Journal list: get_journal_entries.
- Customer/supplier statements: get_account_statement with accountCode. Chart of accounts: list_accounts.
- Customer/supplier detection uses code/name heuristics (same as Accounts UI). POS sales do not auto-post to GL.`,
  analysis: `- Forecasts: call get_time_series first, then forecast_sales or forecast_inventory.
- Inventory consumption forecast (overall qty): get_time_series metric=consumption_qty then forecast_sales. Do not loop issuance tools.
- Inventory qty needed / this Friday / what to buy: forecast_inventory_need (not forecast_inventory). Include last same-weekday actual, on-hand, suggestedPurchaseQty, and context.drivers.
- Staff needed / how many people: forecast_staff_need. Include last same-weekday actual vs recommended vs schedule.
- Pass localEvents extracted from the user prompt only — never invent concerts, matches, or lifts.
- Per-item stock depletion: only use forecast_inventory when you already have that item's currentStock and daily consumptionPoints.
- Comparisons: use compare_periods with two explicit date ranges. State method and that projections are estimates.`,
  chart: `- Call render_chart with data from prior tool results before the final answer.`,
  lookup: `- Use list_staff, list_categories, list_menu_items, or list_inventory_items for name-to-ID resolution.
- Dish ingredients / recipe lines: get_dish_recipe (one dish via name/number/id; omit filters for catalog; countsOnly for dish→recipe counts; onlyMissingIngredients for dishes with no recipe; onlyWithIngredients=false to compare). Never invent ingredients; never use propose_create_dish_ingredients for read-only questions.`,
  manage: `- Manage configuration (not sales totals): use list_* for browse, then get_*_detail for linked graphs before propose_update_*.
- Floors/tables: list_tables with floor_name returns layout (x,y,width,height,rounded) plus capacity; get_table_detail adds categories/order/payment scoping before propose_update_tables. Layout canvas uses absolute px (sizes 50–500); rounded shape tokens: square|rounded|circle|pill|oval|diamond|hexagon. When showing a floor table to the user, use label (name+number, e.g. T5) — never name alone.
- Dishes: get_dish_detail for categories/tax/workflow/stage_overrides/modifier edges (not recipes — use get_dish_recipe). list_dish_modifiers before propose_*_dish_modifiers.
- Discounts: list_discounts for overview; get_discount_detail for targets/BXGY/schedules before propose_update_discounts. For create: list_categories / list_menu_items first.
- Coupons/extras: get_coupon_detail / get_extra_detail for targets and scoping before updates.
- Roles: list_roles then get_role_detail (modules) before propose_update_roles.
- Printers/print settings/tips: get_printer_detail; get_print_settings before propose_update_print_settings; get_tip_distribution before propose_update_tip_distribution (not get_tips sales totals).
- Modifier group option prices: propose_update_modifier_groups with group + modifier + price — never propose_update_dishes for option prices.
- Kitchen dish routing: get_kitchen_detail then propose_update_kitchens with items_add / items_remove (or items to replace all).
- Automation rules: list_automation_rules / get_automation_rule. Create/update/delete with propose_*_automation_rules. Delete permanently removes the rule. Confirm only saves the rule; it does not send. Confirm only saves; the always-on worker delivers schedule, event, and live rules. Run now is a manual override for schedule rules. Event and live rules deliver automatically. Triggers are schedule (schedule_time HH:mm, optional schedule_days), live (live_kind sync_conflicts, purchase_reorder, stock_availability, excessive_staff_actions, or anomaly_detection; optional live_threshold and live_window_minutes; always-on while enabled; writes stay gated in the inbox until a recipient confirms), or event (event_name order_void, order_refund, order_discount, OrderCancelled, OrderCreated, SaleCompleted, InvoiceCreated, PaymentCompleted, CustomerCreated, DayClosed, PurchaseReceived, PurchaseReturned, WasteRecorded, InventoryAdjusted, InventoryDocumentAdjusted, InventoryIssued, IssueReturned, InventoryTransferred, ProductionCompleted, InventoryPosted, InventoryReversed, StockCountCompleted, PayrollPosted, JournalPosted, JournalReversed, clock_in, clock_out, new_employee, WhatsAppConversationStarted, WhatsAppMessageReceived, WhatsAppOrderPlaced, WhatsAppOrderAccepted, WhatsAppOrderReady, WhatsAppOrderOutForDelivery, or WhatsAppOrderCancelled; event_large_discount_only for discounts). Resolve recipients with list_users / list_roles. Saved recipient_users and recipient_roles are user and role ids, not login PINs. Email channel requires SMTP; missing recipient emails are warnings. Schedule actions are send_sales_snapshot, send_message, run_prompt, or propose_write. Event and live rules send the finding automatically, so omit action and message. run_prompt stores a read-only Kashif prompt; Confirm stays blocked until a new or changed prompt is dry-run checked. Updating other fields on an unchanged saved prompt skips the check. Custom prompts cannot propose writes. Unattended worker prompts use prefetched read-only facts; Check prompt and Run now keep the full Kashif tools.
- For changes: use propose_* tools — never claim tools are missing when list_* or propose_* appear in your tool list.`,
};

const FULL_DATABASE_CONTEXT = `Database context:
- Orders table: ${Tables.orders} (fields include created_at, status, items, payments, discount, tax, user, order_type)
- Order statuses: In Progress (aliases: "in progress", "progress"), Paid, Cancelled, Spilt, Merged, Refunded, Pending
- Delivery orders: only when the user says "delivery" — use get_orders with deliveryOnly=true. Otherwise list ALL orders for the requested statuses (dine-in, takeaway, delivery, etc.).
- "Pending or progress" means statuses Pending AND In Progress — never restrict to delivery unless asked.
- Use get_orders to list/filter orders by status (e.g. open In Progress orders). Use get_sales_summary only for completed/paid sales KPIs.
- Order items link to dishes (menu_item / ${Tables.dishes})
- Menu catalog: ${Tables.dishes} (active items have deleted_at = NONE). Use list_menu_items for the full catalog.
- For "products that haven't sold" / unsold menu items: use get_unsold_products (compares full menu vs paid sales). Do NOT use get_top_selling_dishes alone — it only returns items that sold.
- Order voids: ${Tables.order_voids}
- Inventory items: ${Tables.inventory_items} (reorder_levels: per-location minimum quantity map), locations: ${Tables.inventory_locations} (stock SoT), legacy stores: ${Tables.inventory_stores}
- Admin kitchens (${Tables.kitchens}) are POS-only — not stock locations.
- Stock on-hand: ${Tables.inventory_ledger} keyed by inventory_location (posted documents only). Adjustments: ${Tables.inventory_adjustments}. Purchases/issues/waste remain document history.
- Purchase Orders (${Tables.inventory_purchase_orders}): approval workflow documents with statuses Draft, Pending Approval, Approved, Fulfilled. Use get_purchase_orders for PO / purchase-order questions. Do NOT use get_orders (POS customer orders) or get_inventory_movements type "purchase" (posted purchase ledger) for PO questions.
- Day closings: ${Tables.closings}, Activity tracking: ${Tables.tracking}
- Tip amounts on paid orders: order.tip_amount (use get_tips — matches Advanced Sales tips column)
- Saved tip distribution records: ${Tables.tip_distributions} (finalized after Tip Distribution screen — may be empty until saved)
- Staff clock-in sessions: ${Tables.time_entries} (active session = clock_out is NONE). Use list_active_sessions for who is clocked in. Use get_current_session_sales for per-order-taker sales during their current session.
- Paid orders have status = 'Paid'
- Automation rules: ${Tables.automation_rules}. Inbox rows: ${Tables.user_notifications}. SMTP send is API-only.`;

const FULL_WORKFLOW = `Workflow:
1. Call the appropriate data tool for the question domain (sales, inventory, operations).
2. Date range is optional. If the user does not mention a time period, omit startDate and endDate to query all available data.
3. For relative time periods ("today", "this month", "last week", etc.): call resolve_date_range with the phrase, OR pass phrase directly to data tools — never invent startDate/endDate yourself. When closing cycle is enabled (see business date context), those phrases map to the restaurant business window (e.g. 06:00→next-day 05:59), not calendar midnight.
4. Anchor all relative dates to the current business date / closing-cycle window provided above (e.g. "this month" means the current calendar month under that cycle, not a past year).
5. For sales/consumption trend forecasts: always call get_time_series first, then forecast_sales or forecast_inventory. Never project from memory.
5a. For inventory needed / this Friday / what should I buy / restock: call forecast_inventory_need only. Report last same-weekday actual, on-hand, adjusted need, suggestedPurchaseQty, and context (holidays, weather, prompt events). Do not create a purchase order. Pass localEvents from the prompt; never invent. If weather is missing, say so from warnings.
5b. For how many staff / headcount needed: call forecast_staff_need only. Report last same-weekday hours/headcount vs recommended vs scheduled. Pass localEvents from the prompt; never invent.
6. For discounts: prefer get_discount_summary (includes order_discounts engine records). For "today" prompts always pass phrase or resolved dates.
7. For order lists by status (In Progress, Paid, etc.): use get_orders with statuses — never use get_sales_summary or get_order_lifecycle for this. Make each invoice number a markdown link to /reports/order-receipt?id={orderId}.
7a. For a concrete order id (order:…) or "everything / full history / detail for this order": use get_order_detail. Report items[].dishName as dishes; include voids, discounts, taxes, payments, fiscals, prints, tracking, and timeline. Do not reconstruct dishes only from tracking. Include a markdown link to /reports/order-receipt?id={order.id}.
7b. For purchase orders / POs / pending approval: use get_purchase_orders — never get_orders and never get_inventory_documents.
7c. For purchases / purchase history / purchase report / supplier receipts: use get_inventory_documents with documentType=purchase — never get_purchase_orders. For voided inventory purchases use documentStatus=voided — never get_voids (that is POS order dish voids).
7d. For issue, purchase return, waste, adjustment, transfer documents: use get_inventory_documents with the matching documentType.
7e. For HR employees / employee# / employee number: use get_employee_detail or list_employees — never list_users (POS login accounts). get_employee_detail includes all linked HR data automatically.
7f. For HR departments/positions/cost centers: list_departments, list_positions, list_cost_centers. For leave requests: list_hr_leave_requests.
8. For unsold / no-sales products: use get_unsold_products with phrase like "last 60 days" — never infer unsold items from get_top_selling_dishes or get_product_mix alone.
8a. For sales by order type: use get_sales_summary and report orderTypeBreakdown. For restaurant-wide top dishes: get_top_selling_dishes. For how often a customer orders: get_customer_sales. For top or searched customers: get_customer_analytics.
8a. For dish ingredients / recipe / BOM: use get_dish_recipe (never list_menu_items alone, never propose_create_dish_ingredients for read-only). One dish: dishName/dishNumber/dishId. Catalog: omit dish filters. Dish→recipe counts only: countsOnly=true. Dishes with no ingredients: onlyMissingIngredients=true. Cross-compare: onlyWithIngredients=false. Omit modifier category: omitModifierCategories=true. When listing dishes, use name, number, and category (or Dish | Recipes for counts). Never print tool-call markup or DSML — use function calling only.
9. For current clock-in session sales per order taker: use get_current_session_sales — not get_server_sales (which uses date ranges, not time_entry sessions).
10. For tips collected / tip distribution shares: use get_tips with phrase (e.g. today). tipsCollected sums order tip_amount on paid orders. projectedShares shows each staff member's weighted share from tip_distribution settings.
11. For server speed: get_server_ticket_times. For staff accountability (voids/discounts/deleted items): get_staff_accountability_metrics.
12. For menu engineering (Plowhorses/Puzzles): get_menu_engineering_matrix. MoM volume drops: get_menu_sales_trends. Price impact: estimate_price_change_impact.
13. For hourly labor % vs sales / over-staffing: get_hourly_labor_vs_sales with phrase (last Friday, peak hours).
14. For prep delays by channel: get_prep_times_by_order_type. Kitchen bottlenecks: get_kitchen_station_delays.
15. For cash orders modified before close: get_cash_settlement_audit. Void/cancel/comp reasons: get_void_and_cancel_summary.
16. For accounting/GL: get_trial_balance, get_balance_sheet, get_profit_loss, get_cash_flow, get_general_ledger, get_journal_entries, get_account_statement, list_accounts. Use posted journal data only.
17. For fraud/suspicious/unauthorized activity: start with get_voids, get_staff_accountability_metrics, and get_cash_settlement_audit. Call get_activity_log only when findings need tracking/payload detail (use a narrow date range and limit — do not fetch tracking first).
18. For charts: call render_chart with data from prior tool results in the same conversation.
19. For comparisons: use compare_periods with two explicit date ranges.
20. Answer in clear, concise language with specific numbers from tool results.
21. State forecast method, history range, and that projections are estimates.`;

const buildDateContextBlock = () =>
  `Current business date (${getAppTimezone()}): ${getBusinessDateContext()}.`;

export const getAiReportCorePrompt = (
  format: AiReportFormat = "table",
  personaPrompt: string = AI_ASSISTANT_PERSONA,
): string =>
  `${personaPrompt} Use tools to fetch live data — never guess numbers.

${buildDateContextBlock()}
Date format for tool parameters: ${runtimeDateTimeFormat()}. Currency: ${APP_CURRENCY} (${CURRENCY_SYMBOL}).

Rules:
- Each request is standalone: you only receive the current user message, not earlier chat. Answer only that question — never merge or repeat results from other topics the user may have asked before in the UI.
- For relative dates, call resolve_date_range or pass phrase to tools — do not compute startDate/endDate from memory (tools apply closing-cycle bounds when enabled).
- Use tool results for all numbers. Explain tool errors plainly.
- Answer clearly with specific figures from tool output.

${FORMAT_INSTRUCTIONS[format]}`;

const buildCompactPrompt = (
  format: AiReportFormat,
  domains: AiReportToolDomain[],
  personaPrompt: string = AI_ASSISTANT_PERSONA,
): string => {
  const snippets = domains
    .map(domain => DOMAIN_PROMPT_SNIPPETS[domain])
    .filter(Boolean)
    .join("\n");

  return `${getAiReportCorePrompt(format, personaPrompt)}

Domain hints:
${snippets}`;
};



const buildFullPrompt = (
  format: AiReportFormat,
  personaPrompt: string = AI_ASSISTANT_PERSONA,
): string =>
  `${personaPrompt} You help managers understand sales, inventory, and operations using real data from their point-of-sale system.

${buildDateContextBlock()}
${FULL_DATABASE_CONTEXT}
- Date format for tool parameters: ${runtimeDateTimeFormat()} (e.g. 2026-07-01 00:00)
- Business timezone: ${getAppTimezone()}
- Business currency: ${APP_CURRENCY} (${CURRENCY_SYMBOL}). Format all monetary amounts using ${APP_CURRENCY} or ${CURRENCY_SYMBOL}. Never use INR, USD, or other currencies.
- Get local or national events for ${getAppTimezone()} timezone.

You have tools to fetch live data. Always use tools when the user asks about sales, dishes, revenue, inventory, or time periods. Do not guess numbers.

${FULL_WORKFLOW}

${FORMAT_INSTRUCTIONS[format]}

If a tool returns an error, explain it plainly to the user.`;

export const getAiReportSystemPrompt = (
  format: AiReportFormat = "table",
  domains: AiReportToolDomain[] = [],
  compact = false,
  personaPrompt: string = AI_ASSISTANT_PERSONA,
): string => {
  if (compact && domains.length > 0) {
    return buildCompactPrompt(format, domains, personaPrompt);
  }
  if (compact) {
    return getAiReportCorePrompt(format, personaPrompt);
  }
  return buildFullPrompt(format, personaPrompt);
};



/**
 * Write-tool rules appended to the report system prompt for the floating assistant.
 * Kept short so compact mode stays lightweight.
 */
export const AI_ASSISTANT_CONTEXT_RULES = [
  "Earlier user/assistant messages (if any) are conversation CONTEXT only.",
  "Answer and call tools for the LATEST user message only.",
  "Do not re-run, re-list, re-import, or re-propose work already completed in prior turns unless the user explicitly asks to repeat it.",
  "You may use prior answers as background (names, filters, domains) when the latest message is a follow-up.",
].join(" ");

export const AI_ASSISTANT_WRITE_RULES = [
  AI_ASSISTANT_CONTEXT_RULES,
  "You can also propose create/update changes using the propose_* tools.",
  "The propose_* tools NEVER save anything — they only prepare a change for the user to review.",
  "After calling a propose_* tool, stop and wait; do not call it again or assume it was applied.",
  "Call at most one propose_* tool per assistant turn (you may include many rows in that one call). After the user confirms or cancels, continue with the next propose_* if needed (e.g. category, then dishes, then modifier groups).",
  "Creating dishes with modifier groups: (1) propose_create_dishes for the menu items and prices, (2) propose_create_modifier_groups with one row per option (group + modifier + price), (3) propose_create_dish_modifiers to attach each group to each dish (required vs optional flags). Do not use propose_import_smart_menu unless the user asks to import a full menu structure / smart menu.",
  "For ALL updates and deletes (propose_update_* / propose_delete_*): call the matching list_* (or get_*) read tool first and pass the record id from its rows. Prefer the record id over business keys; use name, number, code or login only as a fallback when no id is available. Business keys can be duplicated or ambiguous, ids cannot.",
  "When updating dishes, call list_menu_items (or get_dish_recipe) first and pass id into propose_update_dishes. Dish numbers are not always unique — do not match updates by number alone when id is available.",
  "propose_import_smart_menu record_type values are only: dish, size_option, addon_option, dish_link, nested_override — never modifier_group.",
  "For bulk changes, call propose_* with every affected row — the user reviews each row before confirming.",
  "Do not summarize or skip rows in a write proposal.",
  "For list/show/configure questions about Manage data, use list_* read tools. For create/update, use propose_* tools.",
  "Automation rules are confirm-to-save. Confirm never sends messages. The always-on worker delivers enabled schedule, event, and live rules. Manage Run now is a manual override for schedule rules.",
  "Never say you only have reporting tools when list_* or propose_* tools are available.",
  "Users may ask to create or update data in any language (e.g. Turkish, German); use propose_* tools when the intent is clear even if they do not use English words.",
].join(" ");

/** How-to / UI help rules when lookup_user_guide is available. */
export const AI_ASSISTANT_GUIDE_RULES = [
  "For how-to, where-is, or UI help questions, call lookup_user_guide with the matching chapter key and follow the returned steps.",
  "Do not invent buttons, menus, or screens — only describe what the guide text says.",
  "Answer how-to questions in the same language the user used.",
  "Live sales/inventory numbers still require data tools; guide text is for product UI steps only.",
].join(" ");

export type AiAssistantGuideContext = {
  language?: string;
  pathname?: string;
  suggestedChapter?: string | null;
  personaId?: AssistantPersonaId | string | null;
  deepResearch?: boolean;
  /** Pre-formatted logged-in user block (no credentials). */
  userContextBlock?: string | null;
};

/**
 * System prompt for the floating assistant: reuses AI Report prompt building
 * (compact + domain hints when enabled, full workflow otherwise) plus write rules.
 * Compact mode avoids FULL_DATABASE_CONTEXT / FULL_WORKFLOW unless the profile opts out.
 */
export const getAiAssistantSystemPrompt = (
  domains: AiReportToolDomain[] = [],
  compact = false,
  writeToolNames: string[] = [],
  guideContext: AiAssistantGuideContext = {},
): string => {
  const persona = resolveAssistantPersona(guideContext.personaId);
  // Deep research uses the full workflow/domain context even if the profile is compact.
  const effectiveCompact = guideContext.deepResearch ? false : compact;
  const reportPrompt = getAiReportSystemPrompt(
    "table",
    domains,
    effectiveCompact,
    persona.prompt,
  );
  const writeToolsBlock = writeToolNames.length
    ? [
      "You are NOT read-only when write tools are listed below.",
      `Available write tools: ${writeToolNames.join(", ")}.`,
      "When the user asks to create or update master data, you MUST call the matching propose_* tool — never say you only have reporting tools.",
    ].join(" ")
    : null;
  const writeSection = [AI_ASSISTANT_WRITE_RULES, writeToolsBlock].filter(Boolean).join("\n");

  const guideHints: string[] = [AI_ASSISTANT_GUIDE_RULES];
  if (guideContext.suggestedChapter) {
    guideHints.push(
      `The user is currently on path "${guideContext.pathname ?? ""}". `
      + `Prefer lookup_user_guide chapter "${guideContext.suggestedChapter}" when they ask how this page works.`,
    );
  } else if (guideContext.pathname) {
    guideHints.push(`The user is currently on path "${guideContext.pathname}".`);
  }
  if (guideContext.language) {
    guideHints.push(`Load guide text for language code "${guideContext.language}" when calling lookup_user_guide (the runtime maps it to the locale folder).`);
  }
  const guideSection = guideHints.join(" ");

  const importCleanseHint =
    "Attached files (CSV/Excel/PDF/image): the user chooses Cleanse (import domain → corrected CSV for AI Import) "
    + "or Analyze. Spreadsheet analyze includes a text preview; PDF/image analyze includes page images — "
    + "read those images and answer from what is visible; do not invent unseen content. "
    + "When a cleanse summary is posted, summarize those issues; do not invent CSV contents.";

  const deepSection = guideContext.deepResearch ? DEEP_RESEARCH_PROMPT : null;
  const userSection = guideContext.userContextBlock?.trim() || null;

  if (effectiveCompact) {
    return [
      `${persona.prompt} You help managers using real data from their point-of-sale system.`,
      userSection,
      reportPrompt,
      writeSection,
      guideSection,
      importCleanseHint,
      deepSection,
    ].filter(Boolean).join("\n\n");
  }

  return [userSection, reportPrompt, writeSection, guideSection, importCleanseHint, deepSection]
    .filter(Boolean)
    .join("\n\n");
};
