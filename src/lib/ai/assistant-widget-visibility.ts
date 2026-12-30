import {
  ACCOUNTS,
  ADMIN,
  CLOCK, CLOSING,
  HR,
  INTEGRATIONS,
  INVENTORY,
  LOGIN, LOYALTY, ORDERS,
  REPORTS,
  REPORTS_AI, SETTINGS, SUMMARY,
  TIP_DISTRIBUTION,
} from "@/routes/posr.ts";

/**
 * Routes where the floating AI assistant should appear. Hidden on cashier-facing
 * screens (menu, orders, kitchen, delivery, etc.).
 */
export const isAssistantWidgetPath = (pathname: string): boolean => {
  if (!pathname || pathname === LOGIN) return false;

  if (pathname === CLOCK) return true;
  if (pathname === ADMIN || pathname.startsWith(`${ADMIN}/`)) return true;
  if (pathname === HR || pathname.startsWith(`${HR}/`)) return true;
  if (pathname === TIP_DISTRIBUTION) return true;
  if (pathname === ACCOUNTS || pathname.startsWith(`${ACCOUNTS}/`)) return true;
  if (pathname === INTEGRATIONS || pathname.startsWith(`${INTEGRATIONS}/`)) return true;
  if (pathname === SETTINGS) return true;
  if (pathname === SUMMARY) return true;
  if (pathname === CLOSING) return true;
  if (pathname === ORDERS) return true;
  if (pathname === LOYALTY || pathname.startsWith(`${LOYALTY}/`)) return true;

  if (pathname === INVENTORY || pathname.startsWith(`${INVENTORY}/`)) return true;

  if (pathname === REPORTS || pathname.startsWith(`${REPORTS}/`)) {
    // Dedicated full-page AI report — no floating widget on top.
    return pathname !== REPORTS_AI;
  }

  return false;
};
