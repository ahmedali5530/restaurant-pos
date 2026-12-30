import { apiUrl } from "@/lib/api.service.ts";
import { authHeaders } from "@/lib/session.ts";

export async function sendLoyaltyCampaign(campaignId: string) {
  const res = await fetch(apiUrl(`/loyalty/campaigns/${encodeURIComponent(campaignId)}/send`), {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) {
    throw new Error(json?.error || `Campaign send failed (${res.status})`);
  }
  return json as { ok: true; sent: number; failed: number; skipped: number };
}
