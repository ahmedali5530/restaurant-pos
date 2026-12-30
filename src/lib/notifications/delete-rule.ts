import {Tables} from "@/api/db/tables.ts";
import {toRecordId} from "@/lib/utils.ts";

type DeleteDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown>;
};

export async function permanentlyDeleteAutomationRule(db: DeleteDb, id: string): Promise<void> {
  const idRecord = toRecordId(id.includes(":") ? id : `automation_rule:${id}`);
  await db.query(
    `UPDATE ${Tables.user_notifications} SET rule = none WHERE rule = $id`,
    {id: idRecord},
  );
  await db.query(
    `UPDATE ${Tables.notification_deliveries} SET rule = none WHERE rule = $id`,
    {id: idRecord},
  );
  await db.query(
    `DELETE ${Tables.automation_event_runs} WHERE rule = $id`,
    {id: idRecord},
  );
  await db.query(`DELETE $id`, {id: idRecord});
}
