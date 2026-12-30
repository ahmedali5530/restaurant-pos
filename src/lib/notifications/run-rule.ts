import type {AutomationRule} from "@/api/model/user_notification.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import type {DbClient} from "@/api/reports/shared/types.ts";
import {recordIdToString} from "@/api/reports/shared/records.ts";
import {toRecordId} from "@/lib/utils.ts";
import {apiUrl} from "@/lib/api.service.ts";
import {authHeaders} from "@/lib/session.ts";

type RuleDb = DbClient & {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown>;
};

export async function runAutomationRule(
  _db: RuleDb,
  rule: AutomationRule,
): Promise<{
  delivered: number;
  skipped: number;
}> {
  const id = recordIdToString(rule.id);
  const response = await fetch(apiUrl(`/automation/rules/${encodeURIComponent(id)}/run`), {
    method: "POST",
    headers: authHeaders({"Content-Type": "application/json"}),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((body as {error?: string}).error || `Request failed (${response.status})`);
  }
  return {
    delivered: Number((body as {delivered?: number}).delivered ?? 0),
    skipped: Number((body as {skipped?: number}).skipped ?? 0),
  };
}

export async function loadAutomationRule(db: RuleDb, id: string): Promise<AutomationRule | null> {
  const rows = unwrapQueryResult<AutomationRule>(
    await db.query(`SELECT * FROM $id`, {id: toRecordId(id)}),
  );
  const row = rows[0];
  if (!row?.id || row.deleted_at) return null;
  return {...row, id: recordIdToString(row.id)};
}
