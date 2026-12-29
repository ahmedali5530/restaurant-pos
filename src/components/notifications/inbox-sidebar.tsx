import {useEffect, useMemo, useState} from "react";
import {useOverlayPresence} from "@/hooks/useOverlayPresence.ts";
import {useTranslation} from "react-i18next";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faBell, faBoxArchive, faCheck, faCheckDouble, faTimes} from "@fortawesome/free-solid-svg-icons";
import ScrollContainer from "react-indiana-drag-scroll";
import {Button} from "@/components/common/input/button.tsx";
import {Input} from "@/components/common/input/input.tsx";
import {useInboxNotifications} from "@/hooks/useInboxNotifications.ts";
import {acknowledgeSecurityAlert} from "@/lib/alerts.service.ts";
import {markSecurityNotificationsRead} from "@/lib/notifications/inbox.service.ts";
import {useDB} from "@/api/db/db.ts";
import {cn} from "@/lib/utils.ts";
import type {NotificationSource, UserNotification} from "@/api/model/user_notification.ts";
import {toast} from "sonner";
import {recordIdToString} from "@/api/reports/shared/records.ts";
import {getUserModules} from "@/lib/access.rules.ts";
import {useAtom} from "jotai";
import {appPage} from "@/store/jotai.ts";
import {AiMarkdown} from "@/components/reports/ai/ai.markdown.tsx";
import {WriteProposalPreview} from "@/components/ai-assistant/write-proposal-preview.tsx";
import {useAllowedModules} from "@/hooks/useAllowedModules.ts";
import {
  cancelInboxWriteProposal,
  confirmInboxWriteProposal,
  isPendingInboxWrite,
  rebuildInboxWriteProposal,
} from "@/lib/notifications/inbox-proposal.ts";
import type {WriteProposal} from "@/lib/ai/tools/write-tools.ts";
import type {AssistantDbClient} from "@/lib/ai/assistant-agent.ts";
import {formatDateTime} from "@/lib/datetime.ts";

type InboxGroup = "all" | NotificationSource;

const INBOX_GROUP_ORDER: NotificationSource[] = ["security", "rule", "system", "manual"];

const severityClass = (severity: string) => {
  if (severity === "critical") return "border-danger-500";
  if (severity === "warning") return "border-warning-500";
  return "border-info-500";
};

function InboxIconButton({
  label,
  icon,
  onClick,
  disabled,
  testId,
  className,
}: {
  label: string;
  icon: typeof faCheck;
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface disabled:opacity-40",
        className,
      )}
    >
      <FontAwesomeIcon icon={icon} className="text-sm"/>
    </button>
  );
}

export function InboxToolbarButton() {
  const {t} = useTranslation(["common"]);
  const [open, setOpen] = useState(false);
  const presence = useOverlayPresence(open, 180);
  const inbox = useInboxNotifications(open || presence.mounted);
  const db = useDB();
  const [{user}] = useAtom(appPage);
  const allowedModules = useAllowedModules(user);
  const canAcknowledge = getUserModules(user).some((mod) => (
    mod === "admin.security_alerts" || mod === "admin"
  ));

  return (
    <>
      <button
        type="button"
        title={t("common:inbox.open")}
        aria-label={t("common:inbox.open")}
        data-testid="inbox-toolbar-open"
        onClick={() => setOpen(true)}
        className="relative flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface"
      >
        <FontAwesomeIcon icon={faBell} className="text-sm text-muted"/>
        {inbox.unreadCount > 0 && (
          <span
            data-testid="inbox-unread-badge"
            className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white"
          >
            {inbox.unreadCount > 99 ? "99+" : inbox.unreadCount}
          </span>
        )}
      </button>
      {presence.mounted && (
        <InboxSidebar
          items={inbox.items}
          loading={inbox.loadingList}
          motionState={presence.state}
          onClose={() => setOpen(false)}
          onMarkRead={inbox.markRead}
          onMarkAllRead={inbox.markAllRead}
          onArchive={inbox.archiveOne}
          onArchiveRead={inbox.archiveRead}
          canAcknowledge={canAcknowledge}
          allowedModules={allowedModules}
          userId={user?.id ? recordIdToString(user.id) : undefined}
          onProposalChanged={async () => {
            await inbox.refreshList();
            await inbox.refreshCount();
          }}
          onAcknowledged={async (alertId) => {
            await markSecurityNotificationsRead(db, alertId, recordIdToString(user?.id));
            await inbox.refreshList();
            await inbox.refreshCount();
          }}
        />
      )}
    </>
  );
}

function InboxSidebar({
  items,
  loading,
  motionState,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onArchive,
  onArchiveRead,
  onAcknowledged,
  onProposalChanged,
  canAcknowledge,
  allowedModules,
  userId,
}: {
  items: UserNotification[];
  loading: boolean;
  motionState: "open" | "exiting";
  onClose: () => void;
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onArchive: (id: string) => Promise<void>;
  onArchiveRead: () => Promise<void>;
  onAcknowledged: (alertId: string) => Promise<void>;
  onProposalChanged: () => Promise<void>;
  canAcknowledge: boolean;
  allowedModules: string[];
  userId?: string;
}) {
  const {t} = useTranslation(["common", "admin"]);
  const [group, setGroup] = useState<InboxGroup>("all");

  const groups = useMemo(() => {
    const present = new Set(items.map((item) => item.source));
    return [
      "all" as const,
      ...INBOX_GROUP_ORDER.filter((source) => present.has(source)),
    ];
  }, [items]);

  const selectedGroup = groups.includes(group) ? group : "all";
  const visibleItems = selectedGroup === "all"
    ? items
    : items.filter((item) => item.source === selectedGroup);

  return (
    <div className="fixed inset-0 z-[10000]" data-testid="inbox-sidebar-root">
      <button
        type="button"
        aria-label={t("common:actions.close")}
        className="inbox-backdrop absolute inset-0 bg-neutral-900/40"
        data-testid="inbox-sidebar-backdrop"
        data-state={motionState}
        onClick={onClose}
      />
      <aside
        className="inbox-drawer absolute right-0 top-0 flex h-full w-[min(100vw,24rem)] flex-col border-l border-border bg-surface-elevated shadow-xl"
        data-testid="inbox-sidebar"
        data-state={motionState}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">{t("common:inbox.title")}</h2>
          <div className="flex flex-wrap items-center justify-end gap-1">
            <InboxIconButton
              label={t("common:inbox.markAllRead")}
              icon={faCheckDouble}
              onClick={() => void onMarkAllRead()}
            />
            <InboxIconButton
              label={t("common:inbox.archiveRead")}
              icon={faBoxArchive}
              testId="inbox-archive-read"
              disabled={!items.some((item) => item.read_at)}
              onClick={() => void onArchiveRead()}
            />
            <InboxIconButton
              label={t("common:actions.close")}
              icon={faTimes}
              onClick={onClose}
            />
          </div>
        </div>
        {items.length > 0 && (
          <div className="border-b border-border px-2 py-2" data-testid="inbox-groups">
            <ScrollContainer className="flex flex-row gap-1 p-1" mouseScroll>
              {groups.map((item) => (
                <button
                  key={item}
                  type="button"
                  data-testid={`inbox-group-${item}`}
                  className={cn(
                    "flex-auto whitespace-nowrap rounded-full cursor-pointer pressable !h-[46px] inline-flex items-center justify-center p-[0.75rem]",
                    selectedGroup === item ? "bg-gradient" : "bg-surface-elevated border-3 border-transparent select-none",
                  )}
                  onClick={() => setGroup(item)}
                >
                  {t(`common:inbox.groups.${item}`)}
                </button>
              ))}
            </ScrollContainer>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-3">
          {loading && <p className="text-sm text-muted">{t("common:loading")}</p>}
          {!loading && items.length === 0 && (
            <p className="text-sm text-muted" data-testid="inbox-empty">{t("common:inbox.empty")}</p>
          )}
          {!loading && items.length > 0 && visibleItems.length === 0 && (
            <p className="text-sm text-muted" data-testid="inbox-empty-group">{t("common:inbox.emptyGroup")}</p>
          )}
          <ul className="flex flex-col gap-2">
            {visibleItems.map((item) => (
              <InboxRow
                key={recordIdToString(item.id)}
                item={item}
                canAcknowledge={canAcknowledge}
                allowedModules={allowedModules}
                userId={userId}
                onMarkRead={onMarkRead}
                onArchive={onArchive}
                onAcknowledged={onAcknowledged}
                onProposalChanged={onProposalChanged}
              />
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function InboxRow({
  item,
  canAcknowledge,
  allowedModules,
  userId,
  onMarkRead,
  onArchive,
  onAcknowledged,
  onProposalChanged,
}: {
  item: UserNotification;
  canAcknowledge: boolean;
  allowedModules: string[];
  userId?: string;
  onMarkRead: (id: string) => Promise<void>;
  onArchive: (id: string) => Promise<void>;
  onAcknowledged: (alertId: string) => Promise<void>;
  onProposalChanged: () => Promise<void>;
}) {
  const {t} = useTranslation(["common", "admin"]);
  const db = useDB();
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [proposal, setProposal] = useState<WriteProposal | null>(null);
  const unread = !item.read_at;
  const payload = item.payload ?? {};
  const pendingWrite = isPendingInboxWrite(item);

  const loadProposal = async () => {
    if (!pendingWrite) {
      setProposal(null);
      return;
    }
    try {
      setProposal(await rebuildInboxWriteProposal(db as unknown as AssistantDbClient, t, item));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  const confirmWrite = async () => {
    setBusy(true);
    try {
      const summary = await confirmInboxWriteProposal({
        db: db as unknown as AssistantDbClient,
        t,
        item,
        allowedModules,
        userId,
      });
      toast.success(summary);
      await onProposalChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const cancelWrite = async () => {
    setBusy(true);
    try {
      await cancelInboxWriteProposal(db, item);
      toast.success(t("common:inbox.writeCancelled", {defaultValue: "Proposal discarded"}));
      await onProposalChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void loadProposal();
  }, [item.id, pendingWrite]);

  const acknowledge = async () => {
    if (!item.security_alert) return;
    setBusy(true);
    try {
      await acknowledgeSecurityAlert(item.security_alert, notes.trim() || undefined);
      await onAcknowledged(item.security_alert);
      toast.success(t("admin:securityAlerts.acknowledged", {defaultValue: "Alert acknowledged"}));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li
      className={cn(
        "rounded-lg border border-border border-l-4 bg-surface p-3",
        severityClass(item.severity),
        unread && "bg-surface-elevated",
      )}
      data-testid="inbox-row"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{item.title}</p>
          {item.created_at ? (
            <p className="mt-0.5 text-xs text-muted" data-testid="inbox-row-time">
              {formatDateTime(item.created_at as any)}
            </p>
          ) : null}
          <div className="mt-1 min-w-0 overflow-x-auto text-sm text-muted">
            <AiMarkdown compact>{item.body}</AiMarkdown>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {unread && (
            <InboxIconButton
              label={t("common:inbox.markRead")}
              icon={faCheck}
              className="text-primary-600"
              testId="inbox-mark-read"
              onClick={() => void onMarkRead(recordIdToString(item.id))}
            />
          )}
          <InboxIconButton
            label={t("common:inbox.archive")}
            icon={faBoxArchive}
            className="text-muted"
            testId="inbox-archive"
            onClick={() => void onArchive(recordIdToString(item.id))}
          />
        </div>
      </div>
      {pendingWrite && (
        <div className="mt-2 space-y-2" data-testid="inbox-write-proposal">
          {proposal ? <WriteProposalPreview proposal={proposal}/> : (
            <p className="text-xs text-muted">{t("common:inbox.writeLoading", {defaultValue: "Loading proposal…"})}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              isLoading={busy}
              disabled={!proposal || proposal.hasBlockingErrors}
              data-testid="inbox-write-confirm"
              onClick={() => void confirmWrite()}
            >
              {t("common:aiAssistant.confirm")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              isLoading={busy}
              data-testid="inbox-write-cancel"
              onClick={() => void cancelWrite()}
            >
              {t("common:inbox.writeCancel", {defaultValue: "Cancel"})}
            </Button>
          </div>
        </div>
      )}
      {item.source === "security" && (
        <div className="mt-2 space-y-2 text-xs text-muted">
          {payload.actor_login ? <div>{t("admin:securityAlerts.actor", {defaultValue: "Actor"})}: {String(payload.actor_login)}</div> : null}
          {payload.source_ip ? <div>{t("admin:securityAlerts.sourceIp", {defaultValue: "Source IP"})}: {String(payload.source_ip)}</div> : null}
          {item.security_alert && canAcknowledge && !item.read_at && (
            <>
              <div>
                <Input
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t("admin:securityAlerts.resolutionNotesPlaceholder", {defaultValue: "Resolution notes (optional)"})}
                />
              </div>
              <Button variant="primary" size="sm" isLoading={busy} onClick={() => void acknowledge()}>
                {t("admin:securityAlerts.acknowledge", {defaultValue: "Acknowledge"})}
              </Button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
