import { useEffect, useState } from "react";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import {
  DEFAULT_SHOW_FLOOR_TABLE_AMOUNT,
  SHOW_FLOOR_TABLE_AMOUNT_KEY,
  ShowFloorTableAmountSettings,
} from "@/api/model/show_floor_table_amount.ts";

export type ShowFloorTableAmountDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown[][]>;
};

export const fetchShowFloorTableAmountEnabled = async (
  db: ShowFloorTableAmountDb,
): Promise<boolean> => {
  const [rows] = await db.query(
    `SELECT * FROM ${Tables.settings} WHERE key = $key AND is_global = true LIMIT 1`,
    { key: SHOW_FLOOR_TABLE_AMOUNT_KEY },
  );
  const row = Array.isArray(rows) ? rows[0] : undefined;
  const values = (row as { values?: ShowFloorTableAmountSettings } | undefined)?.values;
  return Boolean(values?.enabled ?? DEFAULT_SHOW_FLOOR_TABLE_AMOUNT.enabled);
};

export const useShowFloorTableAmount = () => {
  const db = useDB();
  const [enabled, setEnabled] = useState(DEFAULT_SHOW_FLOOR_TABLE_AMOUNT.enabled);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const value = await fetchShowFloorTableAmountEnabled(db);
        if (!cancelled) {
          setEnabled(value);
        }
      } catch {
        if (!cancelled) {
          setEnabled(DEFAULT_SHOW_FLOOR_TABLE_AMOUNT.enabled);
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
