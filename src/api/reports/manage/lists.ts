import {Tables} from "@/api/db/tables.ts";
import {formatFloorTableLabel, recordIdToString} from "@/api/reports/shared/records.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import type {DbClient} from "@/api/reports/shared/types.ts";

type ListOptions = {search?: string; limit?: number};
type TableListOptions = ListOptions & {floor_name?: string};
type DiscountListOptions = ListOptions & {active_only?: boolean};
type MenuItemsOptions = {menu_name?: string; search?: string; limit?: number};

const normalizeSearch = (search?: string) => search?.trim().toLowerCase() || "";
const matchesSearch = (haystack: string, search: string) =>
  !search || haystack.toLowerCase().includes(search);

const mapNameId = (rows: Array<{id: unknown; name?: string}>) =>
  rows.map(row => ({
    id: recordIdToString(row.id),
    name: row.name ?? "Unknown",
  }));

export const listFloors = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, priority FROM ${Tables.floors}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{id: unknown; name?: string; priority?: number}>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listTables = async (db: DbClient, options: TableListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const floorName = normalizeSearch(options.floor_name);
  const query = `
    SELECT id, name, number, x, y, width, height, rounded, capacity, allow_multiple_orders,
      floor.name AS floor_name
    FROM ${Tables.tables}
    ORDER BY number ASC
    LIMIT ${limit}
    FETCH floor
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    number?: string | number;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    rounded?: string;
    capacity?: number;
    allow_multiple_orders?: boolean;
    floor_name?: string;
    floor?: {name?: string};
  }>(await db.query(query));

  return rows
    .map(row => {
      const floor = row.floor_name ?? row.floor?.name ?? "";
      const name = row.name ?? "";
      const number = String(row.number ?? "");
      return {
        id: recordIdToString(row.id),
        name,
        number,
        label: formatFloorTableLabel({name, number}),
        floor_name: floor,
        x: row.x ?? null,
        y: row.y ?? null,
        width: row.width ?? null,
        height: row.height ?? null,
        rounded: row.rounded ?? null,
        capacity: row.capacity ?? null,
        allow_multiple_orders: row.allow_multiple_orders ?? null,
      };
    })
    .filter(row => {
      if (floorName && !row.floor_name.toLowerCase().includes(floorName)) return false;
      if (!search) return true;
      return (
        matchesSearch(row.name, search)
        || matchesSearch(row.number, search)
        || matchesSearch(row.label, search)
        || matchesSearch(row.floor_name, search)
      );
    });
};

export const listModifierGroups = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, priority, modifiers FROM ${Tables.modifier_groups}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
    FETCH modifiers, modifiers.modifier
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    priority?: number;
    modifiers?: Array<{
      id?: unknown;
      price?: number;
      modifier?: {id?: unknown; name?: string; number?: string};
    }>;
  }>(await db.query(query));

  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
      options: (row.modifiers ?? []).map(option => ({
        id: recordIdToString(option.modifier?.id ?? option.id),
        name: option.modifier?.name ?? "Unknown",
        number: option.modifier?.number ?? undefined,
        price: option.price ?? 0,
      })),
    }))
    .filter(row => {
      if (!search) return true;
      if (matchesSearch(row.name, search)) return true;
      return row.options.some(option =>
        matchesSearch(option.name, search)
        || matchesSearch(String(option.number ?? ""), search),
      );
    });
};

export const listKitchens = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, priority FROM ${Tables.kitchens}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{id: unknown; name?: string; priority?: number}>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
    }))
    .filter(row => matchesSearch(row.name, search));
};

type KitchenDetailOptions = {name?: string; search?: string};

export const getKitchenDetail = async (db: DbClient, options: KitchenDetailOptions = {}) => {
  const search = normalizeSearch(options.search ?? options.name);
  const nameFilter = normalizeSearch(options.name);
  const query = `
    SELECT id, name, priority, items, printers FROM ${Tables.kitchens}
    ORDER BY priority ASC, name ASC
    LIMIT 50
    FETCH items, printers
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    priority?: number;
    items?: Array<{id?: unknown; name?: string; number?: string | number}>;
    printers?: Array<{id?: unknown; name?: string}>;
  }>(await db.query(query));

  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
      items: (row.items ?? []).map(item => ({
        id: recordIdToString(item.id),
        name: item.name ?? "",
        number: String(item.number ?? ""),
      })),
      printers: (row.printers ?? []).map(printer => ({
        id: recordIdToString(printer.id),
        name: printer.name ?? "",
      })),
    }))
    .filter(row => {
      if (nameFilter && !row.name.toLowerCase().includes(nameFilter)) return false;
      if (!search) return true;
      if (matchesSearch(row.name, search)) return true;
      return row.items.some(item =>
        matchesSearch(item.name, search) || matchesSearch(item.number, search),
      );
    });
};

export const listTaxes = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, rate, priority FROM ${Tables.taxes}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{id: unknown; name?: string; rate?: number; priority?: number}>(
    await db.query(query),
  );
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      rate: row.rate ?? 0,
      priority: row.priority ?? 0,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listDiscounts = async (db: DbClient, options: DiscountListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const activeOnly = options.active_only ?? false;
  const query = `
    SELECT id, name, type, category, scope, application_mode, is_active, priority,
      min_rate, max_rate, max_cap, stackable, exclusive
    FROM ${Tables.discounts}
    ${activeOnly ? "WHERE is_active = true" : ""}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    type?: string;
    category?: string;
    scope?: string;
    application_mode?: string;
    is_active?: boolean;
    priority?: number;
    min_rate?: number;
    max_rate?: number;
    max_cap?: number;
    stackable?: boolean;
    exclusive?: boolean;
  }>(await db.query(query));

  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      type: row.type ?? "",
      category: row.category ?? "",
      scope: row.scope ?? "",
      application_mode: row.application_mode ?? "",
      is_active: row.is_active ?? true,
      priority: row.priority ?? 0,
      min_rate: row.min_rate ?? null,
      max_rate: row.max_rate ?? null,
      max_cap: row.max_cap ?? null,
      stackable: row.stackable ?? true,
      exclusive: row.exclusive ?? false,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listOrderTypes = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, priority, allow_service_charges FROM ${Tables.order_types}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    priority?: number;
    allow_service_charges?: boolean;
  }>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
      allow_service_charges: row.allow_service_charges ?? false,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listPaymentTypes = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, type, priority, tax.name AS tax_name FROM ${Tables.payment_types}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
    FETCH tax
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    type?: string;
    priority?: number;
    tax_name?: string;
    tax?: {name?: string};
  }>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      type: row.type ?? "",
      priority: row.priority ?? 0,
      tax_name: row.tax_name ?? row.tax?.name ?? "",
    }))
    .filter(row => matchesSearch(row.name, search) || matchesSearch(row.type ?? "", search));
};

export const listExtras = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, priority, value, apply_to_all, delivery FROM ${Tables.extras}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    priority?: number;
    value?: number;
    apply_to_all?: boolean;
    delivery?: boolean;
  }>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
      value: row.value ?? 0,
      apply_to_all: row.apply_to_all ?? false,
      delivery: row.delivery ?? false,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listCoupons = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, code, description, coupon_type, is_active, priority,
      discount_type, discount_value, min_order_amount, max_discount_amount,
      stackable, first_order_only
    FROM ${Tables.coupons}
    ORDER BY priority ASC, code ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    code?: string;
    description?: string;
    coupon_type?: string;
    is_active?: boolean;
    priority?: number;
    discount_type?: string;
    discount_value?: number;
    min_order_amount?: number;
    max_discount_amount?: number;
    stackable?: boolean;
    first_order_only?: boolean;
  }>(await db.query(query));

  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      code: row.code ?? "",
      description: row.description ?? "",
      coupon_type: row.coupon_type ?? "",
      is_active: row.is_active ?? true,
      priority: row.priority ?? 0,
      discount_type: row.discount_type ?? "",
      discount_value: row.discount_value ?? null,
      min_order_amount: row.min_order_amount ?? null,
      max_discount_amount: row.max_discount_amount ?? null,
      stackable: row.stackable ?? false,
      first_order_only: row.first_order_only ?? false,
    }))
    .filter(row =>
      matchesSearch(row.code, search)
      || matchesSearch(row.description ?? "", search),
    );
};

export const listMenus = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, priority FROM ${Tables.menus}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{id: unknown; name?: string; priority?: number}>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      priority: row.priority ?? 0,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const getMenuItems = async (db: DbClient, options: MenuItemsOptions = {}) => {
  const limit = options.limit ?? 100;
  const search = normalizeSearch(options.search);
  const menuName = normalizeSearch(options.menu_name);

  if (menuName) {
    const query = `
      SELECT
        menu_item.id AS id,
        menu_item.name AS name,
        menu_item.number AS number,
        menu.name AS menu_name
      FROM ${Tables.menu_menu_items}
      WHERE string::lowercase(menu.name) CONTAINS $menuName
      ORDER BY menu_menu_item.priority ASC
      LIMIT ${limit}
      FETCH menu, menu_item
    `;
    const rows = unwrapQueryResult<{
      id: unknown;
      name?: string;
      number?: string | number;
      menu_name?: string;
      menu?: {name?: string};
      menu_item?: {id?: unknown; name?: string; number?: string | number};
    }>(await db.query(query, {menuName}));

    return rows
      .map(row => {
        const item = row.menu_item;
        return {
          id: recordIdToString(item?.id ?? row.id),
          name: item?.name ?? row.name ?? "",
          number: String(item?.number ?? row.number ?? ""),
          menu_name: row.menu_name ?? row.menu?.name ?? "",
        };
      })
      .filter(row => !search || matchesSearch(row.name, search) || matchesSearch(row.number, search));
  }

  const query = `
    SELECT id, name, number FROM ${Tables.dishes}
    ORDER BY name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{id: unknown; name?: string; number?: string | number}>(
    await db.query(query),
  );
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "",
      number: String(row.number ?? ""),
      menu_name: "",
    }))
    .filter(row => !search || matchesSearch(row.name, search) || matchesSearch(row.number, search));
};

export const listWorkflows = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name FROM ${Tables.workflows}
    ORDER BY name ASC
    LIMIT ${limit}
  `;
  const workflows = mapNameId(unwrapQueryResult(await db.query(query))).filter(row => matchesSearch(row.name, search));
  if (workflows.length === 0) return [];

  const ids = workflows.map(w => w.id);
  const stageQuery = `
    SELECT id, workflow, name, sequence, kitchen.name AS kitchen_name, kitchen.id AS kitchen_id
    FROM ${Tables.workflow_stages}
    WHERE workflow IN $workflows
    ORDER BY sequence ASC
    FETCH kitchen
  `;
  const stages = unwrapQueryResult<{
    id?: unknown;
    workflow: unknown;
    name?: string;
    sequence?: number;
    kitchen_name?: string;
    kitchen_id?: unknown;
    kitchen?: {id?: unknown; name?: string};
  }>(await db.query(stageQuery, {workflows: ids}));

  const stagesByWorkflow = new Map<string, Array<{
    id: string;
    name: string;
    sequence: number;
    kitchen_name: string;
    kitchen_id: string;
  }>>();
  for (const stage of stages) {
    const wfId = recordIdToString(stage.workflow);
    const list = stagesByWorkflow.get(wfId) ?? [];
    list.push({
      id: recordIdToString(stage.id),
      name: stage.name ?? "",
      sequence: stage.sequence ?? 0,
      kitchen_name: stage.kitchen_name ?? stage.kitchen?.name ?? "",
      kitchen_id: recordIdToString(stage.kitchen_id ?? stage.kitchen?.id),
    });
    stagesByWorkflow.set(wfId, list);
  }

  return workflows.slice(0, limit).map(wf => ({
    ...wf,
    stages: stagesByWorkflow.get(wf.id) ?? [],
  }));
};

export const listPrinters = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, type, priority, ip_address, port, print_mode, paper_width_mm FROM ${Tables.printers}
    ORDER BY priority ASC, name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    type?: string;
    priority?: number;
    ip_address?: string;
    port?: number;
    print_mode?: string;
    paper_width_mm?: number;
  }>(await db.query(query));
  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      type: row.type ?? "",
      priority: row.priority ?? 0,
      ip_address: row.ip_address ?? "",
      port: row.port ?? null,
      print_mode: row.print_mode ?? "",
      paper_width_mm: row.paper_width_mm ?? null,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listUsers = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  // Include soft-deleted users so historical reports / AI lookups still resolve names.
  const query = `
    SELECT id, first_name, last_name, login, login_method, email, phone, whatsapp,
      user_role.name AS role_name, user_shift.name AS shift_name
    FROM ${Tables.users}
    ORDER BY first_name ASC, last_name ASC
    LIMIT ${limit}
    FETCH user_role, user_shift
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    first_name?: string;
    last_name?: string;
    login?: string;
    login_method?: string;
    email?: string;
    phone?: string;
    whatsapp?: string;
    role_name?: string;
    shift_name?: string;
    user_role?: {name?: string};
    user_shift?: {name?: string};
  }>(await db.query(query));

  return rows
    .map(row => {
      const name = `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim();
      return {
        id: recordIdToString(row.id),
        name,
        login: row.login ?? "",
        login_method: row.login_method ?? "pin",
        email: row.email ?? "",
        phone: row.phone ?? "",
        whatsapp: row.whatsapp ?? "",
        role_name: row.role_name ?? row.user_role?.name ?? "",
        shift_name: row.shift_name ?? row.user_shift?.name ?? "",
      };
    })
    .filter(row =>
      matchesSearch(row.name, search)
      || matchesSearch(row.login ?? "", search)
      || matchesSearch(row.email ?? "", search)
      || matchesSearch(row.role_name ?? "", search)
      || matchesSearch(row.shift_name ?? "", search),
    );
};

export const listRoles = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name FROM ${Tables.user_roles}
    ORDER BY name ASC
    LIMIT ${limit}
  `;
  return mapNameId(unwrapQueryResult(await db.query(query))).filter(row => matchesSearch(row.name, search));
};

export const listShifts = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, start_time, end_time, ends_next_day FROM ${Tables.shifts}
    ORDER BY name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    start_time?: string;
    end_time?: string;
    ends_next_day?: boolean;
  }>(await db.query(query));

  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "Unknown",
      start_time: row.start_time ?? "",
      end_time: row.end_time ?? "",
      ends_next_day: row.ends_next_day ?? false,
    }))
    .filter(row => matchesSearch(row.name, search));
};

export const listAutomationRules = async (db: DbClient, options: ListOptions = {}) => {
  const limit = options.limit ?? 50;
  const search = normalizeSearch(options.search);
  const query = `
    SELECT id, name, enabled, trigger_type, schedule_time, schedule_days, event_name,
      event_large_discount_only, live_kind, live_threshold, live_window_minutes, action, channels, recipient_users, recipient_roles, message, prompt
    FROM ${Tables.automation_rules}
    WHERE deleted_at = none
    ORDER BY name ASC
    LIMIT ${limit}
  `;
  const rows = unwrapQueryResult<{
    id: unknown;
    name?: string;
    enabled?: boolean;
    trigger_type?: string;
    schedule_time?: string;
    schedule_days?: string[];
    event_name?: string;
    event_large_discount_only?: boolean;
    live_kind?: string;
    live_threshold?: number;
    live_window_minutes?: number;
    action?: string;
    channels?: string[];
    recipient_users?: string[];
    recipient_roles?: string[];
    message?: string;
    prompt?: string;
  }>(await db.query(query));

  return rows
    .map(row => ({
      id: recordIdToString(row.id),
      name: row.name ?? "",
      enabled: row.enabled !== false,
      trigger_type: row.trigger_type ?? "schedule",
      schedule_time: row.schedule_time ?? "",
      schedule_days: row.schedule_days ?? [],
      event_name: row.event_name ?? "",
      event_large_discount_only: Boolean(row.event_large_discount_only),
      live_kind: row.live_kind ?? "",
      live_threshold: row.live_threshold ?? null,
      live_window_minutes: row.live_window_minutes ?? null,
      action: row.action ?? "",
      channels: row.channels ?? [],
      recipient_users: row.recipient_users ?? [],
      recipient_roles: row.recipient_roles ?? [],
      message: row.message ?? "",
      prompt: row.prompt ?? "",
    }))
    .filter(row =>
      matchesSearch(row.name, search)
      || matchesSearch(row.action, search)
      || matchesSearch(row.message, search)
      || matchesSearch(row.prompt, search),
    );
};

export const getAutomationRule = async (
  db: DbClient,
  options: {id?: string; name?: string; search?: string; limit?: number} = {},
) => {
  const rows = await listAutomationRules(db, {
    search: options.search || options.name,
    limit: options.limit ?? 20,
  });
  if (options.id) {
    return rows.filter(row => row.id === options.id || row.id.endsWith(`:${options.id}`));
  }
  if (options.name) {
    const name = options.name.trim().toLowerCase();
    return rows.filter(row => row.name.toLowerCase() === name || row.name.toLowerCase().includes(name));
  }
  return rows;
};
