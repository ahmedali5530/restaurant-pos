import { describe, expect, it } from "vitest";
import { findReservationConflict, reservationsOverlap } from "@/lib/reservations/overlap.ts";

describe("reservation overlap", () => {
  const table = "floor_table:t1";

  it("ignores bookings without the same table", () => {
    expect(reservationsOverlap(
      { table, starts_at: "2026-12-31T19:00:00.000Z", duration_minutes: 90 },
      { starts_at: "2026-12-31T19:00:00.000Z", duration_minutes: 90 },
    )).toBe(false);
  });

  it("detects overlapping windows on one table", () => {
    expect(reservationsOverlap(
      { table, starts_at: "2026-12-31T19:00:00.000Z", duration_minutes: 90 },
      { table, starts_at: "2026-12-31T20:00:00.000Z", duration_minutes: 90 },
    )).toBe(true);
  });

  it("allows back-to-back bookings", () => {
    expect(reservationsOverlap(
      { table, starts_at: "2026-12-31T19:00:00.000Z", duration_minutes: 90 },
      { table, starts_at: "2026-12-31T20:30:00.000Z", duration_minutes: 90 },
    )).toBe(false);
  });

  it("skips cancelled rows and the same record", () => {
    const candidate = { id: "reservation:a", table, starts_at: "2026-12-31T19:00:00.000Z", duration_minutes: 90, status: "confirmed" };
    expect(findReservationConflict(candidate, [
      candidate,
      { id: "reservation:b", table, starts_at: "2026-12-31T19:30:00.000Z", duration_minutes: 90, status: "cancelled" },
    ])).toBeNull();
  });
});
