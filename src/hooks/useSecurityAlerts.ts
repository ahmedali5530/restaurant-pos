/**
 * useSecurityAlertsBadge — polls the gateway for open critical security alerts
 * so the Manage rail icon can show a count. Non-admin users get 0.
 */

import { useQuery } from "@tanstack/react-query";
import { fetchSecurityAlerts, type SecurityAlert } from "@/lib/alerts.service.ts";
import { appPage } from "@/store/jotai.ts";
import { useAtom } from "jotai";
import { getUserModules, moduleMatchCandidates } from "@/lib/access.rules.ts";

const POLL_INTERVAL_MS = 30 * 1000;
const SECURITY_ALERTS_MODULE = "admin.security_alerts";

function useHasSecurityAlertsAccess(): boolean {
  const [page] = useAtom(appPage);
  const modules = getUserModules(page.user);
  return moduleMatchCandidates(SECURITY_ALERTS_MODULE).some((candidate) =>
    modules.includes(candidate)
  );
}

export function useSecurityAlertsBadge(): { criticalCount: number; isLoading: boolean } {
  const isAdmin = useHasSecurityAlertsAccess();

  const { data, isLoading } = useQuery<SecurityAlert[], Error>({
    queryKey: ["security-alerts-badge"],
    queryFn: () => fetchSecurityAlerts({ status: "open", severity: "critical", limit: 50 }),
    enabled: isAdmin,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  return {
    criticalCount: data?.length || 0,
    isLoading: isLoading && isAdmin,
  };
}
