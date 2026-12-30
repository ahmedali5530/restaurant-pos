import type {UserNotification} from "@/api/model/user_notification.ts";
import {toRecordId} from "@/lib/utils.ts";
import {nowSurrealDateTime} from "@/lib/datetime.ts";
import {buildWriteProposal, type TFunc, type WriteProposal} from "@/lib/ai/tools/write-tools.ts";
import {commitWriteProposal} from "@/lib/ai/write-executor.ts";
import {canUseWriteTool} from "@/lib/ai/tools/write-permissions.ts";
import type {ImportDbLike} from "@/lib/data-import/types.ts";
import type {AssistantDbClient} from "@/lib/ai/assistant-agent.ts";

type InboxDb = ImportDbLike & {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown>;
};

export type InboxWritePayload = {
  kind: "write_proposal";
  status?: string;
  toolName: string;
  args: Record<string, unknown>;
};

export function readInboxWritePayload(item: UserNotification): InboxWritePayload | null {
  const payload = item.payload ?? {};
  if (payload.kind !== "write_proposal") return null;
  const toolName = String(payload.toolName ?? "").trim();
  if (!toolName) return null;
  const args = payload.args && typeof payload.args === "object" && !Array.isArray(payload.args)
    ? payload.args as Record<string, unknown>
    : {};
  return {
    kind: "write_proposal",
    status: String(payload.status ?? "pending"),
    toolName,
    args,
  };
}

export function isPendingInboxWrite(item: UserNotification): boolean {
  const payload = readInboxWritePayload(item);
  return Boolean(payload && payload.status !== "applied" && payload.status !== "cancelled");
}

export async function rebuildInboxWriteProposal(
  db: AssistantDbClient,
  t: TFunc,
  item: UserNotification,
): Promise<WriteProposal> {
  const payload = readInboxWritePayload(item);
  if (!payload) {
    throw new Error("This notification has no write proposal");
  }
  return buildWriteProposal(payload.toolName, payload.args, {db, t});
}

export async function confirmInboxWriteProposal(options: {
  db: AssistantDbClient;
  t: TFunc;
  item: UserNotification;
  allowedModules: string[];
  userId?: string;
}): Promise<string> {
  const payload = readInboxWritePayload(options.item);
  if (!payload) {
    throw new Error("This notification has no write proposal");
  }
  if (!canUseWriteTool(payload.toolName, options.allowedModules)) {
    throw new Error(options.t("common:inbox.writeDenied", {
      defaultValue: "You do not have permission to confirm this change",
    }));
  }
  const userId = String(options.userId ?? "").trim();
  if (!userId) {
    throw new Error(options.t("common:inbox.userRequired", {
      defaultValue: "Sign in to confirm this change",
    }));
  }
  const proposal = await rebuildInboxWriteProposal(options.db, options.t, options.item);
  if (proposal.hasBlockingErrors) {
    throw new Error(options.t("common:inbox.writeBlocked", {
      defaultValue: "This proposal has errors and cannot be applied",
    }));
  }
  const summary = await commitWriteProposal(options.db, options.t, proposal, {
    context: {userId, user: {id: userId}},
  });
  if (summary.imported === 0 && summary.failed > 0) {
    throw new Error(summary.errors[0]?.message || options.t("common:inbox.writeFailed", {
      defaultValue: "This proposal could not be applied",
    }));
  }
  await options.db.query(
    `UPDATE $id SET payload = $payload, read_at = $read_at`,
    {
      id: toRecordId(options.item.id),
      payload: {...(options.item.payload ?? {}), kind: "write_proposal", status: "applied"},
      read_at: nowSurrealDateTime(),
    },
  );
  return options.t("common:aiAssistant.applied", {
    imported: summary.imported,
    failed: summary.failed,
    skipped: summary.skipped,
    defaultValue: `Applied: ${summary.imported} created/updated, ${summary.failed} failed, ${summary.skipped} skipped.`,
  });
}

export async function cancelInboxWriteProposal(
  db: InboxDb,
  item: UserNotification,
): Promise<void> {
  await db.query(
    `UPDATE $id SET payload = $payload, read_at = $read_at`,
    {
      id: toRecordId(item.id),
      payload: {...(item.payload ?? {}), kind: "write_proposal", status: "cancelled"},
      read_at: nowSurrealDateTime(),
    },
  );
}
