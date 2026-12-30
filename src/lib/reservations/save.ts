import { Tables } from "@/api/db/tables.ts";
import type { Reservation, ReservationSource, ReservationStatus } from "@/api/model/reservation.ts";
import { toRecordId } from "@/lib/utils.ts";
import { toSurrealDateTime } from "@/lib/datetime.ts";
import { findReservationConflict, reservationRecordId } from "@/lib/reservations/overlap.ts";

export type ReservationDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown>;
  create: (table: string, data: Record<string, unknown>) => Promise<unknown>;
  merge: (id: unknown, data: Record<string, unknown>) => Promise<unknown>;
};

export type ReservationDraft = {
  id?: string;
  customer?: string;
  name: string;
  phone?: string;
  party_size: number;
  starts_at: Date | string;
  duration_minutes?: number;
  table?: string;
  status?: ReservationStatus;
  source?: ReservationSource;
  notes?: string;
};

const queryRows = (result: unknown): any[] => {
  const first = Array.isArray(result) ? result[0] : result;
  return Array.isArray(first) ? first : [];
};

export async function loadReservationRows(db: ReservationDb): Promise<Reservation[]> {
  const [rows] = await db.query(
    `SELECT * FROM ${Tables.reservations} ORDER BY starts_at FETCH customer, table`,
  ) as any;
  return Array.isArray(rows) ? rows : queryRows([rows]);
}

export async function assertReservationAvailable(
  db: ReservationDb,
  draft: ReservationDraft,
): Promise<void> {
  if (!draft.table) return;
  const rows = await loadReservationRows(db);
  const conflict = findReservationConflict(
    {
      id: draft.id,
      table: draft.table,
      starts_at: draft.starts_at,
      duration_minutes: draft.duration_minutes ?? 90,
      status: draft.status ?? "pending",
    },
    rows,
  );
  if (conflict) {
    const error = new Error("TABLE_OVERLAP");
    (error as Error & { code?: string }).code = "TABLE_OVERLAP";
    throw error;
  }
}

const payloadOf = (draft: ReservationDraft) => {
  const payload: Record<string, unknown> = {
    name: draft.name.trim(),
    phone: draft.phone?.trim() || null,
    party_size: Number(draft.party_size) || 1,
    starts_at: toSurrealDateTime(draft.starts_at),
    duration_minutes: Number(draft.duration_minutes) > 0 ? Number(draft.duration_minutes) : 90,
    status: draft.status ?? "pending",
    source: draft.source ?? "staff",
    notes: draft.notes?.trim() || null,
    table: draft.table ? toRecordId(draft.table) : null,
    customer: draft.customer ? toRecordId(draft.customer) : null,
    updated_at: toSurrealDateTime(new Date()),
  };
  return payload;
};

export async function saveReservation(db: ReservationDb, draft: ReservationDraft): Promise<void> {
  if (!draft.name.trim()) throw new Error("NAME_REQUIRED");
  if (!(Number(draft.party_size) >= 1)) throw new Error("PARTY_REQUIRED");
  await assertReservationAvailable(db, draft);
  const payload = payloadOf(draft);
  if (draft.id) {
    await db.merge(toRecordId(draft.id), payload);
    return;
  }
  await db.create(Tables.reservations, {
    ...payload,
    created_at: toSurrealDateTime(new Date()),
  });
}

export async function setReservationStatus(
  db: ReservationDb,
  row: Reservation,
  status: ReservationStatus,
  table?: string,
): Promise<void> {
  const nextTable = table !== undefined ? table : reservationRecordId(row.table);
  await assertReservationAvailable(db, {
    id: reservationRecordId(row.id),
    name: row.name,
    party_size: row.party_size,
    starts_at: row.starts_at,
    duration_minutes: row.duration_minutes,
    table: nextTable || undefined,
    status,
  });
  await db.merge(toRecordId(row.id), {
    status,
    table: nextTable ? toRecordId(nextTable) : null,
    updated_at: toSurrealDateTime(new Date()),
  });
}
