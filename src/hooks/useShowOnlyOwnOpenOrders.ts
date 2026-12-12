import { useEffect, useState } from "react";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import {
  DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS,
  SHOW_ONLY_OWN_OPEN_ORDERS_KEY,
  ShowOnlyOwnOpenOrdersSettings,
} from "@/api/model/show_only_own_open_orders.ts";

export type ShowOnlyOwnOpenOrdersDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown[][]>;
};

export const fetchShowOnlyOwnOpenOrdersEnabled = async (
  db: ShowOnlyOwnOpenOrdersDb,
): Promise<boolean> => {
  const [rows] = await db.query(
    `SELECT * FROM ${Tables.settings} WHERE key = $key AND is_global = true LIMIT 1`,
    { key: SHOW_ONLY_OWN_OPEN_ORDERS_KEY },
  );
  const row = Array.isArray(rows) ? rows[0] : undefined;
  const values = (row as { values?: ShowOnlyOwnOpenOrdersSettings } | undefined)?.values;
  return Boolean(values?.enabled ?? DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS.enabled);
};

export const useShowOnlyOwnOpenOrders = () => {
  const db = useDB();
  const [enabled, setEnabled] = useState(DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS.enabled);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const value = await fetchShowOnlyOwnOpenOrdersEnabled(db);
        if (!cancelled) {
          setEnabled(value);
        }
      } catch {
        if (!cancelled) {
          setEnabled(DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS.enabled);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return { enabled, loading };
};
