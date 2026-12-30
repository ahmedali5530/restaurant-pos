import { apiUrl } from "@/lib/api.service.ts";
import { authHeaders } from "@/lib/session.ts";

export async function notifyReservationGuest(reservationId: string, status: "confirmed" | "cancelled") {
  const res = await fetch(apiUrl(`/loyalty/reservations/${encodeURIComponent(reservationId)}/notify`), {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) {
    throw new Error(json?.error || `Reservation notice failed (${res.status})`);
  }
  return json as { ok: true; sent?: boolean; skipped?: boolean };
}
