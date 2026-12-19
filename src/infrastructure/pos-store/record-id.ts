/**
 * Normalize Surreal record ids for Dexie. Catalog joins and order filters
 * expect `table:id`. The JS SDK returns RecordId objects whose `.id` is only
 * the bare key — peeling that breaks dish/user/table lookups until Reload cache.
 */

function innerId(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === 'object') {
    const nested = (value as { id?: unknown }).id;
    if (nested != null && nested !== value) return innerId(nested);
  }
  const raw = String(value);
  return raw && raw !== 'undefined' && raw !== '[object Object]' ? raw : null;
}

/** True for RecordId / `{ tb, id }` / `{ id }` stubs — not FETCH documents. */
export function isRecordLink(value: unknown): boolean {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return false;
  if (value instanceof Date) return false;
  const row = value as { id?: unknown; tb?: unknown; table?: unknown };
  if (row.tb != null || row.table != null) return row.id != null;
  const keys = Object.keys(row);
  if (keys.length === 0 && typeof (value as { toString?: unknown }).toString === 'function') {
    const text = String(value);
    return !!text && text !== '[object Object]' && text.includes(':');
  }
  return keys.length === 1 && keys[0] === 'id';
}

/**
 * Store-shaped id (`table:id` when the table is known). Returns null for empty
 * / unusable values.
 */
export function toStoreId(value: unknown, table?: string): string | null {
  if (value == null) return null;

  if (typeof value === 'object') {
    const row = value as { id?: unknown; tb?: unknown; table?: unknown };
    const tb = row.tb ?? row.table;
    if (tb != null && row.id != null) {
      const id = innerId(row.id);
      if (id) {
        if (id.includes(':')) return id;
        return `${String(tb)}:${id}`;
      }
    }
    if (typeof (value as { toString?: unknown }).toString === 'function') {
      const text = String(value);
      if (text && text !== '[object Object]' && text.includes(':')) {
        return table && !text.startsWith(`${table}:`) && !text.includes(':')
          ? `${table}:${text}`
          : text;
      }
    }
    if (row.id != null && row.id !== value) {
      return toStoreId(row.id, table);
    }
  }

  const raw = String(value);
  if (!raw || raw === 'undefined' || raw === '[object Object]') return null;
  if (table && !raw.includes(':')) return `${table}:${raw}`;
  return raw;
}

export function keyedStoreId(table: string, value: unknown): string | null {
  return toStoreId(value, table);
}
