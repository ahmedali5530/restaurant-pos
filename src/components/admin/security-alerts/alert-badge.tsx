/**
 * SecurityAlertsBadge — count of open critical security alerts on the Manage
 * rail icon. Renders nothing when the count is 0.
 */

import type { MouseEvent } from "react";
import { useSecurityAlertsBadge } from "@/hooks/useSecurityAlerts.ts";
import { useTranslation } from "react-i18next";

export function SecurityAlertsBadge({ onClick }: { onClick?: (event: MouseEvent) => void }) {
  const { criticalCount } = useSecurityAlertsBadge();
  const { t } = useTranslation(["admin"]);

  if (criticalCount === 0) return null;

  const tooltip = t("admin:securityAlerts.badgeTooltip", {
    defaultValue: "{{count}} open critical alert(s)",
    count: criticalCount,
  });

  return (
    <span
      title={tooltip}
      data-testid="security-alerts-badge"
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick ? (event) => {
        event.stopPropagation();
        onClick(event);
      } : undefined}
      onKeyDown={onClick ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          onClick(event as unknown as MouseEvent);
        }
      } : undefined}
      className="absolute -top-1 -end-1 z-10 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-danger-600 text-white text-[10px] font-bold animate-pulse shadow-md shadow-danger-600/50 ring-2 ring-surface-elevated cursor-pointer"
    >
      {criticalCount > 99 ? "99+" : criticalCount}
    </span>
  );
}
