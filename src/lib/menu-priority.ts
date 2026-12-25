import {Tables} from "@/api/db/tables.ts";
import {toRecordId} from "@/lib/utils.ts";

export const UNCATEGORIZED_ID = "__uncategorized__";

export type MenuPriorityRow = {
  id?: unknown;
  name?: string | null;
  priority?: number | null;
  categories?: Array<{id?: unknown} | string> | null;
};

type QueryDb = {
  query: (sql: string, vars?: Record<string, unknown>) => Promise<unknown>;
};

export function recordKey(id: unknown): string {
  if (id == null) return "";
  if (typeof id === "string") return id;
  if (typeof id === "object" && id !== null && "toString" in id) {
    return String((id as {toString: () => string}).toString());
  }
  return String(id);
}

export function sortByPriorityName<T extends {priority?: number | null; name?: string | null}>(
  a: T,
  b: T,
): number {
  const pa = Number(a?.priority ?? 0);
  const pb = Number(b?.priority ?? 0);
  if (pa !== pb) return pa - pb;
  return String(a?.name ?? "").localeCompare(String(b?.name ?? ""));
}

export function nextPriorityAfter(maxPriority: unknown): number {
  const max = Number(maxPriority);
  if (!Number.isFinite(max)) return 1;
  return Math.trunc(max) + 1;
}

export function assignSequentialPriorities(ids: string[]): Array<{id: string; priority: number}> {
  return ids.map((id, index) => ({id, priority: index + 1}));
}

export function moveId(ids: string[], fromIndex: number, toIndex: number): string[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= ids.length ||
    toIndex >= ids.length ||
    fromIndex === toIndex
  ) {
    return ids;
  }
  const next = [...ids];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function dishCategoryIds(dish: MenuPriorityRow | null | undefined): string[] {
  return (dish?.categories ?? [])
    .map((category) => {
      if (category == null) return "";
      if (typeof category === "string") return category;
      return recordKey(category.id ?? category);
    })
    .filter(Boolean);
}

export function dishInCategory(
  dish: MenuPriorityRow | null | undefined,
  categoryId: string,
): boolean {
  const ids = dishCategoryIds(dish);
  if (categoryId === UNCATEGORIZED_ID) return ids.length === 0;
  return ids.includes(categoryId);
}

export function firstCategoryId(categoryIds: unknown): string | null {
  if (!Array.isArray(categoryIds) || categoryIds.length === 0) return null;
  const first = categoryIds[0];
  if (first == null) return null;
  if (typeof first === "string" || typeof first === "number") {
    const raw = String(first).trim();
    if (!raw) return null;
    return raw.includes(":") ? raw : `category:${raw}`;
  }
  if (typeof first === "object") {
    const value =
      (first as {value?: unknown; id?: unknown}).value ??
      (first as {id?: unknown}).id ??
      first;
    const raw = recordKey(value).trim();
    if (!raw) return null;
    return raw.includes(":") ? raw : `category:${raw}`;
  }
  return null;
}

function firstResultRows(result: unknown): any[] {
  if (!Array.isArray(result)) return [];
  if (result.length > 0 && Array.isArray(result[0])) return result[0] as any[];
  return result as any[];
}

export async function fetchNextDishPriority(
  db: QueryDb,
  categoryIds?: unknown,
): Promise<number> {
  const categoryId = firstCategoryId(
    Array.isArray(categoryIds) ? categoryIds : categoryIds != null ? [categoryIds] : [],
  );

  const sql = categoryId
    ? `SELECT math::max(priority) AS max_value FROM ${Tables.dishes} WHERE deleted_at = none AND $category IN categories GROUP ALL`
    : `SELECT math::max(priority) AS max_value FROM ${Tables.dishes} WHERE deleted_at = none AND (categories = NONE OR categories = [] OR array::len(categories) = 0) GROUP ALL`;

  const result = await db.query(
    sql,
    categoryId ? {category: toRecordId(categoryId)} : {},
  );
  const rows = firstResultRows(result);
  return nextPriorityAfter(rows?.[0]?.max_value);
}

export function isBlankPriority(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
}
