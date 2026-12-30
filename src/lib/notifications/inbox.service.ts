import type {UserNotification} from "@/api/model/user_notification.ts";
import {Tables} from "@/api/db/tables.ts";
import {unwrapQueryResult} from "@/api/reports/shared/query.ts";
import {recordIdToString} from "@/api/reports/shared/records.ts";
import {toRecordId} from "@/lib/utils.ts";
import {nowSurrealDateTime} from "@/lib/datetime.ts";

type InboxDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown>;
};

const alertKey = (id: unknown): string => {
  const raw = String(id ?? "");
  const colon = raw.lastIndexOf(":");
  return colon >= 0 ? raw.slice(colon + 1) : raw;
};

const mapInboxRow = (row: UserNotification): UserNotification => ({
  ...row,
  id: recordIdToString(row.id),
  security_alert: row.security_alert ? alertKey(row.security_alert) : null,
});

const keepOpenInboxRows = async (db: InboxDb, rows: UserNotification[]): Promise<UserNotification[]> => {
  const keys = [...new Set(
    rows
      .filter((row) => row.source === "security" && row.security_alert)
      .map((row) => alertKey(row.security_alert)),
  )];
  if (!keys.length) return rows;

  const result = await db.query(
    `SELECT id, status FROM security_alerts WHERE id IN $ids`,
    {ids: keys.map((key) => toRecordId(`security_alerts:${key}`))},
  );
  const openKeys = new Set(
    unwrapQueryResult<{id?: unknown; status?: string}>(result)
      .filter((alert) => alert.status === "open")
      .map((alert) => alertKey(alert.id)),
  );
  return rows.filter((row) => row.source !== "security" || !row.security_alert || openKeys.has(alertKey(row.security_alert)));
};

const readCount = (result: unknown): number => {
  const rows = unwrapQueryResult<{count?: number}>(result);
  return Number(rows[0]?.count ?? 0) || 0;
};

export const fetchUnreadNotificationCount = async (db: InboxDb, userId: string): Promise<number> => {
  const recipient = toRecordId(userId);
  const [countResult, securityResult] = await Promise.all([
    db.query(
      `SELECT count() AS count FROM ${Tables.user_notifications}
       WHERE recipient = $recipient AND read_at = none AND archived_at = none AND source != 'security'
       GROUP ALL`,
      {recipient},
    ),
    db.query(
      `SELECT id, source, security_alert FROM ${Tables.user_notifications}
       WHERE recipient = $recipient AND read_at = none AND archived_at = none AND source = 'security'`,
      {recipient},
    ),
  ]);
  const securityRows = await keepOpenInboxRows(
    db,
    unwrapQueryResult<UserNotification>(securityResult).map(mapInboxRow),
  );
  return readCount(countResult) + securityRows.length;
};

export const fetchInboxNotifications = async (
  db: InboxDb,
  userId: string,
  limit = 50,
): Promise<UserNotification[]> => {
  const result = await db.query(
    `SELECT * FROM ${Tables.user_notifications}
     WHERE recipient = $recipient AND archived_at = none
     ORDER BY created_at DESC
     LIMIT ${Math.min(Math.max(limit, 1), 100)}`,
    {recipient: toRecordId(userId)},
  );
  const rows = unwrapQueryResult<UserNotification>(result).map(mapInboxRow);
  return keepOpenInboxRows(db, rows);
};

export const markNotificationRead = async (db: InboxDb, id: string, userId: string): Promise<void> => {
  await db.query(
    `UPDATE $id SET read_at = $read_at WHERE recipient = $recipient AND read_at = none`,
    {id: toRecordId(id), recipient: toRecordId(userId), read_at: nowSurrealDateTime()},
  );
};

export const markAllNotificationsRead = async (db: InboxDb, userId: string): Promise<void> => {
  await db.query(
    `UPDATE ${Tables.user_notifications} SET read_at = $read_at
     WHERE recipient = $recipient AND read_at = none AND archived_at = none`,
    {recipient: toRecordId(userId), read_at: nowSurrealDateTime()},
  );
};

export const archiveNotification = async (db: InboxDb, id: string, userId: string): Promise<void> => {
  const archivedAt = nowSurrealDateTime();
  await db.query(
    `UPDATE $id SET archived_at = $archived_at
     WHERE recipient = $recipient AND archived_at = none`,
    {id: toRecordId(id), recipient: toRecordId(userId), archived_at: archivedAt},
  );
  await db.query(
    `UPDATE $id SET read_at = $archived_at
     WHERE recipient = $recipient AND read_at = none`,
    {id: toRecordId(id), recipient: toRecordId(userId), archived_at: archivedAt},
  );
};

export const archiveReadNotifications = async (db: InboxDb, userId: string): Promise<void> => {
  await db.query(
    `UPDATE ${Tables.user_notifications} SET archived_at = $archived_at
     WHERE recipient = $recipient AND read_at != none AND archived_at = none`,
    {recipient: toRecordId(userId), archived_at: nowSurrealDateTime()},
  );
};

export const markSecurityNotificationsRead = async (
  db: InboxDb,
  securityAlertId: string,
  userId: string,
): Promise<void> => {
  await db.query(
    `UPDATE ${Tables.user_notifications} SET read_at = $read_at
     WHERE security_alert = $alert AND recipient = $recipient AND read_at = none`,
    {alert: alertKey(securityAlertId), recipient: toRecordId(userId), read_at: nowSurrealDateTime()},
  );
};
