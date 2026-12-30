import type {AiReportFormat} from "@/lib/ai.report.storage.ts";
import {isOrderDetailPrompt, isOrderListByStatusPrompt} from "@/lib/ai/order-query.ts";
import {isDishRecipePrompt, isUnsoldProductsPrompt} from "@/lib/ai/product-query.ts";
import {isCurrentSessionSalesPrompt, isActiveSessionsPrompt} from "@/lib/ai/session-query.ts";
import {isTipsPrompt} from "@/lib/ai/tip-query.ts";
import {FRAUD_AUDIT_TOOL_NAMES, isFraudSuspiciousPrompt} from "@/lib/ai/fraud-query.ts";
import {CHANGEFEED_TOOL_NAME, isChangefeedPrompt} from "@/lib/ai/changefeed-query.ts";
import {isPurchaseOrderPrompt} from "@/lib/ai/purchase-order-query.ts";
import {isInventoryNeedPrompt, isStaffNeedPrompt} from "@/lib/ai/demand-query.ts";
import {isPurchaseLedgerPrompt, shouldExcludePurchaseOrderTool, shouldExcludePosVoidTools, shouldPreferInventoryDocumentsTool} from "@/lib/ai/inventory-operation-query.ts";
import {isEmployeeDetailPrompt, isHrEmployeePrompt, isHrOperationPrompt} from "@/lib/ai/employee-query.ts";
import type {OpenAIToolDefinition} from "@/lib/openai.service.ts";
import {AI_REPORT_TOOLS} from "@/lib/ai/tools/definitions.ts";
import {AI_REPORT_COMPACT_TOOLS, getCompactToolByName} from "@/lib/ai/tools/compact-definitions.ts";
import {
  AI_REPORT_TOOL_CATEGORIES,
  type AiReportToolDomain,
} from "@/lib/ai/tools/categories.ts";
import {filterToolsByPermissions} from "@/lib/ai/tools/permissions.ts";

const SALES_KEYWORDS = /\b(sales|revenue|dishes?|dish|product|menu|items|server|servers|tips?|tip|voids?|discount|coupon|tax|day[\s-]?part|product mix|top selling|unsold|haven't sold|hasn't sold|dashboard|health overview|kpi|ticket\s*time|fastest|slowest|plowhorses?|puzzles?|menu\s+engineering|accountability|turn[\s-]?around|yemek|yemeği|menü|customers?|loyalty|how often|visit frequency|order types?)\b/i;
const INVENTORY_KEYWORDS = /\b(inventory|stock|reorder|consumption|issuance|issued|waste|purchase\s+orders?|pending\s+approval|awaiting\s+approval|purchase|issue|adjustment|ledger|location|transfer|kitchen reconciliation|sale vs consumption|stock flow|opening stock|closing stock|period cost|below reorder)\b/i;
const OPERATIONS_KEYWORDS = /\b(orders?|order\s*id|order:|order\s+detail|dossier|everything\s+for\s+order|delivery|expense|activity log|audit|cash closing|closing|clocked in|clock[\s-]?in|active session|prep|preparation|delay|kitchen|station|cancel|comp|modified|settled|fraud|fraudulent|suspicious|anomal\w*|tamper(?:ing)?|unauthorized|theft)\b/i;
const LABOR_KEYWORDS = /\b(labor|labour|payroll|overtime|attendance|scheduled|shift|employee|staff cost|labor cost|labor percent|labor %|workforce|hr|over[\s-]?staff|hourly)\b/i;
const ACCOUNTS_KEYWORDS = /\b(trial balance|balance sheet|profit(?:\s*(?:&|and)\s*loss)?|p\s*&\s*l|cash flow|general ledger|journal\s+entr(?:y|ies)|chart of accounts|gl\b|accounts receivable|accounts payable|customer statement|supplier statement|debit|credit|ledger|net profit|assets?|liabilit(?:y|ies)|equity)\b/i;
const ANALYSIS_KEYWORDS = /\b(forecast|predict|compare|comparison|vs\.?|versus|trend|time series|projection|estimate)\b/i;
const CHART_KEYWORDS = /\b(chart|graph|plot|visuali[sz]e|line chart|bar chart|pie chart)\b/i;
const LOOKUP_KEYWORDS = /\b(staff|server named|cashier|category|categories|menu item|inventory item|find item|lookup)\b/i;
const MANAGE_ENTITY_KEYWORDS =
  /\b(floors?|tables?|modifier groups?|modifiers?|kitchens?|coupons?|menus?|workflows?|printers?|print settings?|tip distribution|users?|roles?|shifts?|discount rules?|extras?|payment types?|order types?|which tables?|dish modifiers?|role modules?|automation rules?|notification rules?|scheduled (alerts?|reports?|messages?))\b/i;
const MANAGE_READ_KEYWORDS =
  /\b(show|list|display|which|what are|get all|configured|active automatic|detail|targets?|modules?)\b/i;
const MANAGE_DISCOUNT_CONFIG =
  /\b(discount rule|automatic discount|buy.?x.?get.?y|bxgy|list.*discounts?|active discounts?|buy \d+ get \d+|discount targets?)\b/i;
const SALES_DISCOUNT_REPORT =
  /\b(discount summary|total discounts?|discounts? (given|applied|amount)|discount report)\b/i;
const SALES_TAX_REPORT = /\b(tax summary|tax report|total tax)\b/i;

export interface SelectToolsResult {
  tools: OpenAIToolDefinition[];
  domains: AiReportToolDomain[];
}

const detectDomainsFromPrompt = (prompt: string, format: AiReportFormat): Set<AiReportToolDomain> => {
  const domains = new Set<AiReportToolDomain>();

  if (isPurchaseOrderPrompt(prompt)) {
    domains.add("inventory");
  }

  if (isOrderListByStatusPrompt(prompt) || isActiveSessionsPrompt(prompt) || isOrderDetailPrompt(prompt)) {
    domains.add("operations");
  }
  if (isUnsoldProductsPrompt(prompt) || isTipsPrompt(prompt) || isCurrentSessionSalesPrompt(prompt)) {
    domains.add("sales");
  }
  if (isDishRecipePrompt(prompt)) {
    domains.add("lookup");
    domains.add("sales");
  }

  if (isInventoryNeedPrompt(prompt)) {
    domains.add("inventory");
    domains.add("analysis");
  }
  if (isStaffNeedPrompt(prompt)) {
    domains.add("labor");
    domains.add("analysis");
  }
  if (isHrOperationPrompt(prompt)) {
    domains.add("hr");
    domains.add("labor");
  }

  if (SALES_KEYWORDS.test(prompt) && !isPurchaseLedgerPrompt(prompt)) {
    domains.add("sales");
  } else if (SALES_KEYWORDS.test(prompt.replace(/\bvoid(?:ed|s)?\b/gi, ""))) {
    domains.add("sales");
  }
  if (INVENTORY_KEYWORDS.test(prompt)) {
    domains.add("inventory");
  }
  if (OPERATIONS_KEYWORDS.test(prompt) && !isPurchaseOrderPrompt(prompt)) {
    domains.add("operations");
  }
  if (LABOR_KEYWORDS.test(prompt)) {
    domains.add("labor");
  }
  if (ACCOUNTS_KEYWORDS.test(prompt)) {
    domains.add("accounts");
  }
  if (ANALYSIS_KEYWORDS.test(prompt)) {
    domains.add("analysis");
  }
  if (format === "chart" || CHART_KEYWORDS.test(prompt)) {
    domains.add("chart");
  }
  if (LOOKUP_KEYWORDS.test(prompt)) {
    domains.add("lookup");
  }

  const isManageDiscount = MANAGE_DISCOUNT_CONFIG.test(prompt) && !SALES_DISCOUNT_REPORT.test(prompt);
  const isManageTax = /\b(list|show|configured)\b/i.test(prompt) && /\btaxes?\b/i.test(prompt) && !SALES_TAX_REPORT.test(prompt);
  const isManageEntity =
    MANAGE_ENTITY_KEYWORDS.test(prompt)
    || isManageDiscount
    || isManageTax
    || (MANAGE_READ_KEYWORDS.test(prompt) && /\b(floor|table|user|role|shift|coupon|menu|workflow|printer|print settings?|tip distribution|kitchen|modifier|extra|payment type|order type|dish|automation rule|notification rule)\b/i.test(prompt));

  if (isManageEntity) {
    domains.add("manage");
  }

  if (isFraudSuspiciousPrompt(prompt)) {
    domains.add("operations");
    domains.add("sales");
  }
  if (isChangefeedPrompt(prompt)) {
    domains.add("operations");
  }

  if (domains.size === 0) {
    domains.add("sales");
  }

  if (domains.has("analysis") && !domains.has("sales") && !domains.has("inventory")) {
    domains.add("sales");
  }

  return domains;
};

const collectToolNames = (domains: Set<AiReportToolDomain>, prompt: string): string[] => {
  const names = new Set<string>(AI_REPORT_TOOL_CATEGORIES.core);

  for (const domain of domains) {
    for (const name of AI_REPORT_TOOL_CATEGORIES[domain]) {
      names.add(name);
    }
  }

  if (isFraudSuspiciousPrompt(prompt)) {
    for (const name of FRAUD_AUDIT_TOOL_NAMES) {
      names.add(name);
    }
  }

  if (isInventoryNeedPrompt(prompt)) {
    names.add("forecast_inventory_need");
  }
  if (isStaffNeedPrompt(prompt)) {
    names.add("forecast_staff_need");
  }
  if (isDishRecipePrompt(prompt)) {
    names.add("get_dish_recipe");
    names.add("list_menu_items");
  }
  if (isChangefeedPrompt(prompt)) {
    names.add(CHANGEFEED_TOOL_NAME);
  }

  return Array.from(names);
};

const filterInventoryToolsForPrompt = (toolNames: string[], prompt: string): string[] => {
  let names = toolNames;
  if (shouldExcludePurchaseOrderTool(prompt)) {
    names = names.filter(name => name !== "get_purchase_orders");
  }
  if (shouldExcludePosVoidTools(prompt)) {
    names = names.filter(name => name !== "get_voids" && name !== "get_void_and_cancel_summary");
  }
  if (isHrEmployeePrompt(prompt)) {
    names = names.filter(name => name !== "list_users" && name !== "list_staff");
  }
  return names;
};

const prioritizeEmployeeDetailTool = (toolNames: string[], prompt: string): string[] => {
  if (!isEmployeeDetailPrompt(prompt)) {
    return toolNames;
  }
  const rest = toolNames.filter(name => name !== "get_employee_detail");
  return ["get_employee_detail", ...rest];
};

const prioritizeInventoryDocumentTool = (toolNames: string[], prompt: string): string[] => {
  if (!shouldPreferInventoryDocumentsTool(prompt)) {
    return toolNames;
  }
  const rest = toolNames.filter(name => name !== "get_inventory_documents");
  return ["get_inventory_documents", ...rest];
};

const CUSTOMER_SALES_PROMPT =
  /\b(how often|visit frequency|this customer|that customer|customer named|loyalty card|card number)\b/i;
const CUSTOMER_RANK_PROMPT =
  /\b(top customers?|frequent customers?|customer analytics|which customers?|loyal customers?)\b/i;
const ORDER_TYPE_SALES_PROMPT =
  /\b(order types?|dine[- ]?in|takeaway|take[- ]?away|delivery sales)\b/i;
const TOP_DISH_PROMPT =
  /\b(top dishes?|top selling|best[- ]selling|best selling)\b/i;

const prioritizeNamedTool = (toolNames: string[], name: string): string[] => {
  if (!toolNames.includes(name)) {
    return toolNames;
  }
  return [name, ...toolNames.filter(tool => tool !== name)];
};

const prioritizeCustomerAndSalesTools = (toolNames: string[], prompt: string): string[] => {
  let names = toolNames;
  if (CUSTOMER_SALES_PROMPT.test(prompt)) {
    names = prioritizeNamedTool(names, "get_customer_analytics");
    names = prioritizeNamedTool(names, "get_customer_sales");
  } else if (CUSTOMER_RANK_PROMPT.test(prompt)) {
    names = prioritizeNamedTool(names, "get_customer_analytics");
  }
  if (ORDER_TYPE_SALES_PROMPT.test(prompt) && !CUSTOMER_SALES_PROMPT.test(prompt)) {
    names = prioritizeNamedTool(names, "get_sales_summary");
  }
  if (TOP_DISH_PROMPT.test(prompt) && !CUSTOMER_SALES_PROMPT.test(prompt)) {
    names = prioritizeNamedTool(names, "get_top_selling_dishes");
  }
  return names;
};

const prioritizeDishRecipeTool = (toolNames: string[], prompt: string): string[] => {
  if (!isDishRecipePrompt(prompt)) {
    return toolNames;
  }
  const rest = toolNames.filter(name => name !== "get_dish_recipe");
  return ["get_dish_recipe", ...rest];
};

const applyChangefeedToolFilter = (toolNames: string[], prompt: string): string[] => {
  const without = toolNames.filter(name => name !== CHANGEFEED_TOOL_NAME);
  if (!isChangefeedPrompt(prompt)) {
    return without;
  }
  return without.includes(CHANGEFEED_TOOL_NAME)
    ? without
    : [CHANGEFEED_TOOL_NAME, ...without];
};

export const applyPromptToolFilters = (toolNames: string[], prompt: string): string[] => {
  let names = filterInventoryToolsForPrompt(toolNames, prompt);
  names = prioritizeInventoryDocumentTool(names, prompt);
  names = prioritizeEmployeeDetailTool(names, prompt);
  names = prioritizeDishRecipeTool(names, prompt);
  names = prioritizeCustomerAndSalesTools(names, prompt);
  names = applyChangefeedToolFilter(names, prompt);
  return names;
};

const resolveToolDefinitions = (toolNames: string[], compact: boolean): OpenAIToolDefinition[] => {
  if (!compact) {
    const nameSet = new Set(toolNames);
    return AI_REPORT_TOOLS.filter(tool => nameSet.has(tool.function.name));
  }

  return toolNames
    .map(name => getCompactToolByName(name))
    .filter((tool): tool is OpenAIToolDefinition => tool !== undefined);
};

export const detectDomainsForPrompt = (
  prompt: string,
  format: AiReportFormat = "table",
): AiReportToolDomain[] => Array.from(detectDomainsFromPrompt(prompt, format));

export const selectToolsForPrompt = (
  prompt: string,
  format: AiReportFormat = "table",
  allowedModules: string[] = [],
  compact = false,
): SelectToolsResult => {
  // Exclusive toolset for changefeed asks — never offer sales/manage tools alongside.
  // RBAC: reports.changefeed (or parent reports / reports.ai). Empty after filter
  // means denied — agents must not invent a missing-tool story; they get a deny msg.
  if (isChangefeedPrompt(prompt)) {
    const def = AI_REPORT_TOOLS.find(t => t.function.name === CHANGEFEED_TOOL_NAME)
      ?? getCompactToolByName(CHANGEFEED_TOOL_NAME);
    const permitted = def
      ? (allowedModules.length ? filterToolsByPermissions([def], allowedModules) : [def])
      : [];
    return {tools: permitted, domains: ["operations"]};
  }

  if (!compact) {
    let tools = allowedModules.length
      ? filterToolsByPermissions(AI_REPORT_TOOLS, allowedModules)
      : [...AI_REPORT_TOOLS];
    tools = tools.filter(t => t.function.name !== CHANGEFEED_TOOL_NAME);
    return {tools, domains: []};
  }

  const domains = detectDomainsFromPrompt(prompt, format);
  let toolNames = applyPromptToolFilters(collectToolNames(domains, prompt), prompt);
  let tools = resolveToolDefinitions(toolNames, true);

  if (allowedModules.length) {
    tools = filterToolsByPermissions(tools, allowedModules);
  }

  return {tools, domains: Array.from(domains)};
};

export const getAllCompactTools = (): OpenAIToolDefinition[] => AI_REPORT_COMPACT_TOOLS;
