export const ACTIVE_RESERVATION_STATUSES = ["pending", "confirmed", "seated"] as const;

export type ReservationWindow = {
  id?: unknown;
  table?: unknown;
  starts_at?: unknown;
  duration_minutes?: unknown;
  status?: unknown;
};

export const reservationRecordId = (value: unknown): string => {
  if (value == null) return "";
  if (typeof value === "object") {
    const rec = value as { tb?: unknown; id?: unknown; toString?: () => string };
    if (typeof rec.toString === "function") {
      const text = rec.toString();
      if (text && text !== "[object Object]") return text;
    }
    if (rec.tb != null && rec.id != null) return `${rec.tb}:${rec.id}`;
    if (rec.id != null) return reservationRecordId(rec.id);
  }
  return String(value);
};

export const reservationStartMs = (value: unknown): number => {
  if (value == null || value === "") return NaN;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "object" && typeof (value as { toDate?: () => Date }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate().getTime();
  }
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : NaN;
};

export const reservationEndMs = (row: ReservationWindow): number => {
  const start = reservationStartMs(row.starts_at);
  const minutes = Number(row.duration_minutes);
  const duration = Number.isFinite(minutes) && minutes > 0 ? minutes : 90;
  return start + duration * 60_000;
};

export const reservationsOverlap = (left: ReservationWindow, right: ReservationWindow): boolean => {
  const leftTable = reservationRecordId(left.table);
  const rightTable = reservationRecordId(right.table);
  if (!leftTable || !rightTable || leftTable !== rightTable) return false;
  const leftStart = reservationStartMs(left.starts_at);
  const rightStart = reservationStartMs(right.starts_at);
  if (!Number.isFinite(leftStart) || !Number.isFinite(rightStart)) return false;
  return leftStart < reservationEndMs(right) && rightStart < reservationEndMs(left);
};

export const findReservationConflict = (
  candidate: ReservationWindow,
  rows: ReservationWindow[],
): ReservationWindow | null => {
  const candidateId = reservationRecordId(candidate.id);
  const status = String(candidate.status || "pending");
  if (!ACTIVE_RESERVATION_STATUSES.includes(status as typeof ACTIVE_RESERVATION_STATUSES[number])) {
    return null;
  }
  if (!reservationRecordId(candidate.table)) return null;
  for (const row of rows) {
    if (candidateId && reservationRecordId(row.id) === candidateId) continue;
    if (!ACTIVE_RESERVATION_STATUSES.includes(String(row.status || "") as typeof ACTIVE_RESERVATION_STATUSES[number])) {
      continue;
    }
    if (reservationsOverlap(candidate, row)) return row;
  }
  return null;
};
