import {useEffect, useRef, useState} from "react";
import {useMasterNotifications, type MasterNotification, type MasterNotificationType} from "@/hooks/useMasterNotifications.ts";
import {formatDateTime} from "@/lib/datetime.ts";
import i18n from "@/lib/i18n.ts";
import { ArrowCounterClockwise, Clock, Percent, Prohibit, PushPin, UserPlus, X } from "@phosphor-icons/react";
import {AppIcon} from "@/components/common/icons/app-icon.tsx";

const AUTO_DISMISS_MS = 6000;

const ICON_BY_TYPE: Record<MasterNotificationType, typeof Clock> = {
  clock_in: Clock,
  clock_out: Clock,
  void: Prohibit,
  refund: ArrowCounterClockwise,
  discount: Percent,
  new_employee: UserPlus,
};

const SEVERITY_CLASSES: Record<MasterNotification["severity"], string> = {
  info: "border-primary-500 bg-surface-elevated",
  warning: "border-warning-500 bg-warning-50 dark:bg-warning-950",
  critical: "border-danger-500 bg-danger-50 dark:bg-danger-950",
};

function NotificationItem({
  notification,
  onDismiss,
}: {
  notification: MasterNotification;
  onDismiss: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [pinned, setPinned] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (pinned) return;
    timerRef.current = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);

  return (
    <div
      role="status"
      onClick={() => setPinned(true)}
      className={`pointer-events-auto flex items-start gap-3 w-96 max-w-[90vw] rounded-lg border-l-4 shadow-lg px-4 py-3 cursor-pointer transition-all duration-300 ease-out ${SEVERITY_CLASSES[notification.severity]} ${
        mounted ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"
      }`}
    >
      <AppIcon icon={ICON_BY_TYPE[notification.type]} className="mt-0.5 text-lg opacity-80" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-sm">{notification.title}</p>
          {pinned && <PushPin className="text-[10px] opacity-60" />}
        </div>
        <p className="text-sm text-muted break-words">{notification.message}</p>
        {notification.at ? (
          <p className="mt-0.5 text-xs text-muted">{formatDateTime(notification.at)}</p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={i18n.t('toast:notifications.dismiss', {defaultValue: 'Dismiss'})}
        onClick={(event) => {
          event.stopPropagation();
          onDismiss();
        }}
        className="opacity-50 hover:opacity-100 shrink-0"
      >
        <X />
      </button>
    </div>
  );
}

export function MasterNotificationCenter() {
  const {notifications, dismiss} = useMasterNotifications();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[2000] flex flex-col gap-2 pointer-events-none">
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onDismiss={() => dismiss(notification.id)}
        />
      ))}
    </div>
  );
}
