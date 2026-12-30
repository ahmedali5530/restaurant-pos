import {useCallback, useEffect, useRef, useState} from "react";
import {useAtom} from "jotai";
import {eq} from "surrealdb";
import {appPage} from "@/store/jotai.ts";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {recordIdToString} from "@/api/reports/shared/records.ts";
import {toRecordId} from "@/lib/utils.ts";
import {
  archiveNotification,
  archiveReadNotifications,
  fetchInboxNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications/inbox.service.ts";
import type {UserNotification} from "@/api/model/user_notification.ts";

const FALLBACK_POLL_MS = 60_000;

export function useInboxNotifications(sidebarOpen: boolean) {
  const db = useDB();
  const queryRef = useRef(db.query);
  queryRef.current = db.query;
  const liveRef = useRef(db.live);
  liveRef.current = db.live;
  const [{user}] = useAtom(appPage);
  const userId = user?.id ? recordIdToString(user.id) : "";

  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<UserNotification[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const refreshCount = useCallback(async () => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }
    try {
      const count = await fetchUnreadNotificationCount({query: queryRef.current}, userId);
      setUnreadCount(count);
    } catch {
      // Inbox must never interrupt POS flow.
    }
  }, [userId]);

  const refreshList = useCallback(async () => {
    if (!userId) {
      setItems([]);
      return;
    }
    setLoadingList(true);
    try {
      const rows = await fetchInboxNotifications({query: queryRef.current}, userId, 50);
      setItems(rows);
    } catch {
      setItems([]);
    } finally {
      setLoadingList(false);
    }
  }, [userId]);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount]);

  useEffect(() => {
    if (!sidebarOpen) {
      setItems([]);
      return;
    }
    void refreshList();
  }, [sidebarOpen, refreshList]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let subscription: {kill: () => Promise<void>} | null = null;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;

    const startFallback = () => {
      if (fallbackTimer) return;
      fallbackTimer = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        if (typeof navigator !== "undefined" && navigator.onLine === false) return;
        void refreshCount();
      }, FALLBACK_POLL_MS);
    };

    void liveRef.current(Tables.user_notifications, (_action, value) => {
      const recipient = recordIdToString((value as {recipient?: unknown})?.recipient);
      if (recipient && recipient !== userId) return;
      void refreshCount();
      if (sidebarOpen) void refreshList();
    }, eq("recipient", toRecordId(userId))).then((sub) => {
      if (cancelled) {
        void sub.kill().catch(() => undefined);
        return;
      }
      subscription = sub;
    }).catch(() => {
      if (!cancelled) startFallback();
    });

    const onVisibility = () => {
      if (!document.hidden) void refreshCount();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (fallbackTimer) clearInterval(fallbackTimer);
      if (subscription) void subscription.kill().catch(() => undefined);
    };
  }, [userId, sidebarOpen, refreshCount, refreshList]);

  const markRead = useCallback(async (id: string) => {
    await markNotificationRead({query: queryRef.current}, id, userId);
    setItems((current) => current.map((row) => (
      String(row.id) === String(id) ? {...row, read_at: new Date().toISOString()} : row
    )));
    await refreshCount();
  }, [refreshCount, userId]);

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    await markAllNotificationsRead({query: queryRef.current}, userId);
    setItems((current) => current.map((row) => ({...row, read_at: row.read_at ?? new Date().toISOString()})));
    setUnreadCount(0);
  }, [userId]);

  const archiveOne = useCallback(async (id: string) => {
    await archiveNotification({query: queryRef.current}, id, userId);
    setItems((current) => current.filter((row) => String(row.id) !== String(id)));
    await refreshCount();
  }, [refreshCount, userId]);

  const archiveRead = useCallback(async () => {
    if (!userId) return;
    await archiveReadNotifications({query: queryRef.current}, userId);
    setItems((current) => current.filter((row) => !row.read_at));
    await refreshCount();
  }, [refreshCount, userId]);

  return {
    unreadCount,
    items,
    loadingList,
    markRead,
    markAllRead,
    archiveOne,
    archiveRead,
    refreshCount,
    refreshList,
  };
}
