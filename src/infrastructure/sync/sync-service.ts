import { nanoid } from 'nanoid';
import { posStore } from '@/infrastructure/pos-store/pos-store.ts';
import { scrubOrderOutboxPayload } from '@/infrastructure/pos-store/commands.ts';
import {
  applyRemoteEvent,
  projectSnapshotOrder,
  projectSnapshotRecords,
} from '@/infrastructure/pos-store/projection.ts';
import type { NumberSeries, PendingNumberReservation, SyncPhase } from '@/infrastructure/pos-store/types.ts';
import { Tables } from '@/api/db/tables.ts';
import { getBusinessDayUnixRange } from '@/lib/datetime.ts';
import {
  normalizeNumberPolicy,
  NUMBER_POLICY_KEY,
  policyUsesLocalInvoicePool,
} from '@/lib/number-policy.ts';
import {
  fetchSnapshotPage,
  handshake,
  pullEvents,
  pushOperations,
  reserveNumbers,
} from './gateway-client.ts';
import { setSyncStatus } from './sync-status.ts';
import {
  clearConflictAutoRetry,
  conflictAutoRetryEligible,
  noteConflictAutoRetry,
} from './conflict-auto-retry.ts';

const DAY_SCOPED_NUMBER_SERIES = new Set<NumberSeries>(['invoice', 'receipt']);

/** Catalog first (through printers) so the menu can project before orders. */
const CATALOG_SNAPSHOT_TABLES = [
  Tables.order_types,
  Tables.categories,
  Tables.dishes,
  Tables.documents,
  Tables.modifier_groups,
  Tables.modifiers,
  Tables.dish_modifier_groups,
  Tables.dish_modifier_availability,
  Tables.floors,
  Tables.tables,
  Tables.kitchens,
  Tables.workflows,
  Tables.workflow_stages,
  Tables.payment_types,
  Tables.loyalty_programs,
  Tables.customer_groups,
  Tables.taxes,
  Tables.menus,
  Tables.menu_menu_items,
  Tables.settings,
  // Roles before users so rider/permission joins resolve after Refresh catalog.
  Tables.user_roles,
  Tables.users,
  Tables.extras,
  Tables.discounts,
  Tables.discount_reasons,
  Tables.coupons,
  Tables.printers,
] as const;

const SNAPSHOT_TABLES = [
  ...CATALOG_SNAPSHOT_TABLES,
  Tables.customers,
  'coupon_redemption',
  Tables.orders,
  Tables.order_items,
  Tables.order_items_kitchen,
  'order_void',
  'order_refund',
  'order_print',
] as const;

/** Snapshot tables that are not plain catalog rows. */
const OPERATIONAL_TABLES = new Set<string>([
  'order',
  'order_item',
  'order_item_kitchen',
  'customer',
  'coupon_redemption',
  'order_void',
  'order_refund',
  'order_print',
]);

/**
 * Reserved int ranges per series. Invoice numbers are usually gateway-minted;
 * `auto_id` always uses a local reserved block. When the restaurant chooses
 * pool/hybrid mint, invoice rejoins this refill loop.
 */
const NUMBER_BLOCK_SIZE = 10;
const NUMBER_REFILL_THRESHOLD = NUMBER_BLOCK_SIZE / 2;

async function numberSeriesForPolicy(): Promise<NumberSeries[]> {
  try {
    const row = await posStore.getGlobalSetting(NUMBER_POLICY_KEY);
    const policy = normalizeNumberPolicy(row?.values ?? row?.payload?.values);
    // Invoice pools only for terminal/hybrid mint. auto_id is always
    // gateway-minted on CREATE — never refill local auto_id blocks.
    if (policyUsesLocalInvoicePool(policy)) {
      return ['invoice'];
    }
  } catch {
    // Default: gateway mint — no local number pools.
  }
  return [];
}

let syncInFlight: Promise<void> | null = null;
/** Set when synchronize() is requested while a run is already in flight. */
let syncAgain = false;
/** Set by synchronize({ force: true }) — the next push ignores backoff. */
let forceNextPush = false;

async function hydrateSnapshot(
  terminalId: string,
  options?: { scope?: 'catalog' | 'full' },
): Promise<void> {
  const catalogOnly = options?.scope === 'catalog';
  setSyncStatus({ phase: 'hydrating' });
  // Catalog refresh always starts clean — never resume a mid-flight full snapshot token.
  let resumeToken: string | null = catalogOnly
    ? null
    : (await posStore.getSyncCursor()).snapshotResumeToken ?? null;
  let complete = false;
  let highWatermark = 0;
  let pages = 0;
  const maxPages = 5_000;
  let catalogNotified = catalogOnly
    ? false
    : !!(await posStore.getSyncCursor()).catalogReady;

  while (!complete) {
    if (pages >= maxPages) {
      throw new Error('Snapshot hydration exceeded page limit');
    }
    const previousToken = resumeToken;
    const page = await fetchSnapshotPage({
      terminalId,
      resumeToken,
      limit: 200,
      scope: catalogOnly ? 'catalog' : 'full',
    });
    pages += 1;
    highWatermark = page.highWatermark;
    if (page.page.kind === 'records' && page.page.table && page.page.records?.length) {
      const table = page.page.table;
      if (table === 'order') {
        for (const record of page.page.records) {
          await projectSnapshotOrder(record);
        }
      } else if (OPERATIONAL_TABLES.has(table)) {
        await projectSnapshotRecords(table, page.page.records);
      } else {
        await posStore.upsertCatalogRecords(table, page.page.records);
        // Floor tables also feed the live lock store.
        if (table === 'floor_table') await projectSnapshotRecords(table, page.page.records);
      }
    }
    // Records are the truth at snapshot time. Gateway no longer pages historical
    // sync_event rows; the cursor jumps to the watermark when complete and pull
    // continues from there.
    resumeToken = page.resumeToken;
    complete = page.complete;
    if (!complete && resumeToken === previousToken) {
      throw new Error('Snapshot pagination stalled (resume token did not advance)');
    }
    const markCatalogReady = !catalogNotified && (page.catalogComplete || complete);
    if (catalogOnly) {
      // Keep pull cursor / hydrated / snapshotResumeToken — orders stay live.
      if (markCatalogReady) {
        await posStore.setSyncCursor({ catalogReady: true });
        catalogNotified = true;
        notifyCatalogReady();
      }
    } else {
      await posStore.setSyncCursor({
        snapshotResumeToken: resumeToken,
        highWatermark,
        ...(markCatalogReady ? { catalogReady: true } : {}),
        ...(complete ? { catalogReady: true, hydrated: true } : { hydrated: false }),
        cursor: complete ? highWatermark : (await posStore.getSyncCursor()).cursor,
      });
      if (markCatalogReady) {
        catalogNotified = true;
        notifyCatalogReady();
      }
    }
  }

  if (catalogOnly && !catalogNotified) {
    await posStore.setSyncCursor({ catalogReady: true });
    notifyCatalogReady();
  }
}

/**
 * Project one gateway event into Dexie. Events this terminal produced are
 * already applied locally (Dexie-first) and are skipped so a delayed echo can
 * never roll back newer local state.
 */
type PullApply = 'operational' | 'lock-chrome' | 'lock' | false;

async function applyPullEvent(event: any, terminalId: string): Promise<PullApply> {
  if (!event) return false;
  if (String(event.terminal_id ?? event.terminalId ?? '') === terminalId) return false;
  const lockOnly = isLockOnlyEvent(event);
  const recordId = lockOnly ? lockRecordId(event) : '';
  const before = lockOnly && recordId ? await posStore.getTableLock(recordId) : undefined;
  const chromeBefore = `${!!before?.is_locked}:${before?.locked_by ?? ''}`;
  await applyRemoteEvent(event);
  if (!lockOnly) return 'operational';
  const after = recordId ? await posStore.getTableLock(recordId) : undefined;
  const chromeAfter = `${!!after?.is_locked}:${after?.locked_by ?? ''}`;
  return chromeAfter !== chromeBefore ? 'lock-chrome' : 'lock';
}

function notifyRemoteChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('posr-posstore-write'));
    window.dispatchEvent(new CustomEvent('posr-operational-orders-updated'));
  }
}

/** Lock icon changed. Heartbeat-only updates do not use this. */
function notifyLockChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('posr-table-locks-updated'));
  }
}

const LOCK_FIELD_KEYS = new Set(['is_locked', 'locked_by', 'locked_at']);

function isLockOnlyEvent(event: any): boolean {
  const payload = event?.payload ?? event;
  const table = String(payload?.table ?? event?.aggregate_type ?? event?.aggregateType ?? '');
  if (table !== 'floor_table') return false;
  const data = payload?.data;
  if (!data || typeof data !== 'object') return false;
  const keys = Object.keys(data);
  return keys.length > 0 && keys.every((key) => LOCK_FIELD_KEYS.has(key));
}

function lockRecordId(event: any): string {
  const payload = event?.payload ?? event;
  const raw = payload?.recordId ?? event?.aggregate_id ?? event?.aggregateId ?? '';
  return String(raw);
}

/** Catalog tables finished; UI may project menu/floors while orders still hydrate. */
function notifyCatalogReady(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('posr-catalog-ready'));
  }
}

/**
 * Drop settled Dexie orders older than 1d in batches (keeps identity / numbers).
 * @param maxBatches  Initialize uses a higher cap so a bloated till can recover
 *   in one refresh without Reload cache.
 */
async function pruneStaleOperationalBatches(maxBatches = 5): Promise<number> {
  let total = 0;
  for (let i = 0; i < maxBatches; i += 1) {
    const removed = await posStore.pruneStaleOperationalOrders({
      limit: 500,
      silent: true,
    });
    total += removed;
    if (removed === 0) break;
  }
  if (total > 0) notifyRemoteChange();
  return total;
}

const SYNC_WAKE_DEBOUNCE_MS = 1_500;

export class TerminalSyncService {
  private wakeTimer: ReturnType<typeof setTimeout> | null = null;
  private wakeResolvers: Array<() => void> = [];

  /**
   * Coalesce live-query wakes into one sync. Callers that must push immediately
   * (payment, reconnect, Sync now) keep using synchronize().
   */
  scheduleSynchronize(): Promise<void> {
    return new Promise((resolve) => {
      this.wakeResolvers.push(resolve);
      if (this.wakeTimer != null) return;
      this.wakeTimer = setTimeout(() => {
        this.wakeTimer = null;
        const resolvers = this.wakeResolvers.splice(0);
        void this.synchronize()
          .catch(() => undefined)
          .finally(() => {
            for (const done of resolvers) done();
          });
      }, SYNC_WAKE_DEBOUNCE_MS);
    });
  }

  /**
   * Force-push once, then poll Dexie until absolute invoice (+ optional auto_id).
   * Does not hammer /sync — at most one retry push if assignments are still missing.
   */
  async awaitOrderNumbers(
    orderId: string,
    options?: { timeoutMs?: number; requireAutoId?: boolean },
  ): Promise<boolean> {
    const timeoutMs = options?.timeoutMs ?? 15_000;
    // Invoice is the user-facing absolute number; auto_id is optional unless asked.
    const requireAutoId = options?.requireAutoId === true;
    const key = orderId.includes(':') ? orderId : `order:${orderId}`;
    const deadline = Date.now() + timeoutMs;

    const hasNumbers = async (): Promise<boolean> => {
      const row = await posStore.getOrder(key).catch(() => null);
      if (!row) return false;
      const hasInvoice =
        (typeof row.invoice_display === 'string' && row.invoice_display.trim().length > 0)
        || (row.invoice_number != null && Number.isFinite(Number(row.invoice_number)));
      if (!hasInvoice) return false;
      if (!requireAutoId) return true;
      return row.auto_id != null && Number.isFinite(Number(row.auto_id));
    };

    if (await hasNumbers()) return true;

    try {
      await this.synchronize({ force: true });
    } catch {
      // Concurrent sync may still land assignments — keep polling Dexie.
    }

    if (await hasNumbers()) return true;

    // One delayed retry covers the case where CREATE landed in the outbox after
    // a racing drain of an empty batch. Never re-sync on every poll tick.
    let retried = false;
    while (Date.now() < deadline) {
      if (await hasNumbers()) return true;
      await new Promise<void>((resolve) => setTimeout(resolve, 150));
      if (!retried && Date.now() >= deadline - timeoutMs + 1_500) {
        retried = true;
        try {
          await this.synchronize({ force: true });
        } catch {
          // ignore
        }
      }
    }
    return hasNumbers();
  }

  async initialize(online: boolean): Promise<void> {
    await posStore.initialize();
    // Lighten a bloated local cache before sync — does not touch identity/numbers.
    // Up to ~25k settled orders per boot so a 700k-history site recovers without Reload cache.
    await pruneStaleOperationalBatches(50);
    if (!online) {
      setSyncStatus({ phase: 'offline' });
      return;
    }
    setSyncStatus({ phase: 'initializing' });
    const identity = await posStore.getTerminalIdentity();
    await handshake({ terminalId: identity.terminalId });
    const cursor = await posStore.getSyncCursor();
    if (!cursor.hydrated) {
      await hydrateSnapshot(identity.terminalId);
      await posStore.reconcileOrderItemLinks();
      await pruneStaleOperationalBatches();
    }
    await this.synchronize();
  }

  /**
   * Settings → Reload cache. Online-only: refuse before touching Dexie so an
   * offline wipe cannot leave the terminal empty with no warm path.
   */
  async rehydrateFromServer(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const err = new Error('OFFLINE');
      (err as Error & { code?: string }).code = 'OFFLINE';
      throw err;
    }
    setSyncStatus({ phase: 'hydrating', lastError: null });
    // Silent wipe: avoid notifyWrite → debounced sync racing the new snapshot.
    await posStore.clearLocalData({ silent: true });
    const identity = await posStore.getTerminalIdentity();
    await handshake({ terminalId: identity.terminalId });
    await hydrateSnapshot(identity.terminalId);
    await posStore.reconcileOrderItemLinks();
    await pruneStaleOperationalBatches();
    // Refill here — synchronize() can skip runSync when another tab holds the
    // leader lock, which left terminals with an empty invoice pool after Reload cache.
    await this.refillNumbers(identity.terminalId, { required: true });
    await this.synchronize({ force: true });
  }

  /**
   * Settings → Refresh catalog. Re-downloads menu/floors/payments/taxes/… only.
   * Does not wipe orders, customers, outbox, or the pull cursor.
   */
  async rehydrateCatalogFromServer(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const err = new Error('OFFLINE');
      (err as Error & { code?: string }).code = 'OFFLINE';
      throw err;
    }
    setSyncStatus({ phase: 'hydrating', lastError: null });
    await posStore.clearCatalogData([...CATALOG_SNAPSHOT_TABLES], { silent: true });
    const identity = await posStore.getTerminalIdentity();
    await handshake({ terminalId: identity.terminalId });
    await hydrateSnapshot(identity.terminalId, { scope: 'catalog' });
    setSyncStatus({ phase: 'idle', lastError: null });
  }

  /**
   * @param options.force  Ignore outbox backoff (operator pressed "Sync now").
   */
  async synchronize(options?: { force?: boolean }): Promise<void> {
    // A write during an in-flight sync must not be dropped: mark a follow-up
    // pass so we drain ops that were enqueued after getPendingOutbox().
    if (options?.force) forceNextPush = true;
    if (syncInFlight) {
      syncAgain = true;
      return syncInFlight;
    }

    const run = async () => {
      do {
        syncAgain = false;
        if (typeof navigator !== 'undefined' && navigator.locks?.request) {
          await navigator.locks.request(
            'posr-terminal-sync-leader',
            { mode: 'exclusive', ifAvailable: true },
            async (lock) => {
              if (!lock) {
                // Another tab is syncing — skip this cycle.
                return;
              }
              await this.runSync();
            },
          );
        } else {
          await this.runSync();
        }
      } while (syncAgain);
    };

    syncInFlight = run().finally(() => {
      syncInFlight = null;
    });
    return syncInFlight;
  }

  /** Re-queue a conflicted operation and push immediately. */
  async retryConflict(operationId: string): Promise<void> {
    clearConflictAutoRetry(operationId);
    await posStore.retryConflict(operationId);
    await this.refreshStatus();
    await this.synchronize({ force: true });
  }

  /**
   * Re-queue every open conflict and force-push once. Used by Sync all and by
   * the operator when auto-retry has exhausted cooldowns.
   */
  async retryAllConflicts(): Promise<number> {
    const conflicts = await posStore.getOpenConflicts();
    for (const conflict of conflicts) clearConflictAutoRetry(conflict.operationId);
    const count = await posStore.retryAllConflicts();
    await this.refreshStatus();
    if (count > 0) await this.synchronize({ force: true });
    return count;
  }

  /** Drop a conflicted operation (kept for audit) and refresh the banner. */
  async discardConflict(operationId: string): Promise<void> {
    clearConflictAutoRetry(operationId);
    await posStore.discardConflict(operationId);
    await this.refreshStatus();
  }

  private async refreshStatus(extra?: { lastSyncedAt?: string }): Promise<void> {
    const conflicts = await posStore.getOpenConflicts();
    const pending = await posStore.getPendingOutbox();
    setSyncStatus({
      phase: conflicts.length ? 'conflict' : 'idle',
      pendingCount: pending.length,
      failedCount: pending.filter((row) => row.status === 'failed').length,
      conflictCount: conflicts.length,
      ...(extra ?? {}),
    });
  }

  private async runSync(): Promise<void> {
    const identity = await posStore.getTerminalIdentity();
    setSyncStatus({ phase: 'syncing', lastError: null });
    const force = forceNextPush;
    forceNextPush = false;

    try {
      await this.refillNumbers(identity.terminalId);

      // Local orphan links + outbox data.items would re-poison Surreal after a repair.
      await posStore.reconcileOrderItemLinks();

      const backoffUntil = force ? null : await posStore.getOutboxBackoffUntil();
      const pending = backoffUntil ? [] : await posStore.getPendingOutbox();
      const operations = pending
        .map((row) => row.operation)
        .filter((op): op is NonNullable<typeof op> => !!op)
        .map((op) => ({
          ...op,
          payload: scrubOrderOutboxPayload(op.payload),
        }))
        .sort((a, b) => Number(a.sequence ?? 0) - Number(b.sequence ?? 0));

      // Push in small batches so a hung Surreal write cannot stall all 40+ ops,
      // and the toolbar can show remaining count between batches.
      const PUSH_BATCH_SIZE = 5;
      if (operations.length > 0) {
        setSyncStatus({ phase: 'syncing', pendingCount: operations.length });
        for (let offset = 0; offset < operations.length; offset += PUSH_BATCH_SIZE) {
          const batch = operations.slice(offset, offset + PUSH_BATCH_SIZE);
          let result: Awaited<ReturnType<typeof pushOperations>>;
          try {
            result = await pushOperations({
              terminalId: identity.terminalId,
              operations: batch,
            });
          } catch (error) {
            // Transport / timeout: only this batch is unconfirmed.
            const message = error instanceof Error ? error.message : String(error);
            await posStore.markOutboxPushFailed(
              batch.map((op) => op.operationId),
              message,
            );
            throw error;
          }
          if (result.assignments?.length) {
            await posStore.applyInvoiceAssignments(result.assignments);
          }
          if (result.accepted?.length) {
            for (const operationId of result.accepted) clearConflictAutoRetry(operationId);
            await posStore.markOutboxAccepted(result.accepted);
          }
          for (const conflict of result.conflicts ?? []) {
            // Stale APPLY_TIMEOUT rows from the old gateway guard must stay retryable.
            if (conflict.code === 'APPLY_TIMEOUT' || conflict.code === 'APPLY_FAILED') {
              await posStore.markOutboxPushFailed([conflict.operationId], conflict.message);
              continue;
            }
            await posStore.markOutboxConflict(
              conflict.operationId,
              conflict.code,
              conflict.message,
            );
          }
          const remaining = Math.max(0, operations.length - offset - batch.length);
          setSyncStatus({
            phase: 'syncing',
            pendingCount: remaining,
            lastError: null,
          });
        }
      }

      let cursor = (await posStore.getSyncCursor()).cursor;
      let hasMore = true;
      let applied = 0;
      let lockChrome = 0;
      while (hasMore) {
        const pulled = await pullEvents({
          terminalId: identity.terminalId,
          cursor,
        });
        for (const event of pulled.events ?? []) {
          const kind = await applyPullEvent(event, identity.terminalId);
          if (kind === 'operational') applied += 1;
          else if (kind === 'lock-chrome') lockChrome += 1;
        }
        cursor = pulled.cursor;
        hasMore = !!pulled.hasMore;
        await posStore.setSyncCursor({
          cursor,
          highWatermark: pulled.highWatermark,
        });
      }
      if (applied > 0) notifyRemoteChange();
      else if (lockChrome > 0) notifyLockChange();

      // Self-heal conflicts after pull: refresh versions and re-queue eligible
      // ops so the next synchronize pass drains them without UI clicks.
      const requeued = await this.autoRequeueConflicts();
      if (requeued > 0) {
        forceNextPush = true;
        syncAgain = true;
      }

      // Keep Dexie to ~1 day of settled checks (open checks always kept).
      await pruneStaleOperationalBatches();

      await this.refreshStatus({ lastSyncedAt: new Date().toISOString() });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const offline =
        typeof navigator !== 'undefined' && navigator.onLine === false;
      const pending = await posStore.getPendingOutbox().catch(() => []);
      setSyncStatus({
        phase: offline ? 'offline' : 'error',
        lastError: message,
        pendingCount: pending.length,
        failedCount: pending.filter((row) => row.status === 'failed').length,
      });
      throw error;
    }
  }

  /**
   * Re-queue open conflicts whose auto-retry cooldown has elapsed. Returns how
   * many ops were moved back to pending. Exhausted ops stay for Sync all.
   */
  private async autoRequeueConflicts(): Promise<number> {
    const conflicts = await posStore.getOpenConflicts();
    if (conflicts.length === 0) return 0;

    const now = Date.now();
    const eligibleIds = [
      ...new Set(
        conflicts
          .map((row) => row.operationId)
          .filter((id) => conflictAutoRetryEligible(id, now)),
      ),
    ];
    if (eligibleIds.length === 0) return 0;

    let count = 0;
    for (const operationId of eligibleIds) {
      await posStore.retryConflict(operationId);
      noteConflictAutoRetry(operationId, now);
      count += 1;
    }
    return count;
  }

  private async refillNumbers(
    terminalId: string,
    options?: { required?: boolean },
  ): Promise<void> {
    const { day, startUnix, endUnix } = getBusinessDayUnixRange();
    let lastError: unknown;
    const seriesList = await numberSeriesForPolicy();

    for (const series of seriesList) {
      try {
        const dayScoped = DAY_SCOPED_NUMBER_SERIES.has(series);
        if (dayScoped) {
          await posStore.discardStaleNumberReservations(series, day);
          const pending = await posStore.getPendingNumberReservation(series);
          if (pending && pending.scopeId && pending.scopeId !== day) {
            await posStore.setPendingNumberReservation(series, null);
          }
        }

        const available = await posStore.countReservedNumbers(
          series,
          dayScoped ? day : undefined,
        );
        if (available > NUMBER_REFILL_THRESHOLD) continue;

        const newPending = (): PendingNumberReservation => ({
          // nanoid works on HTTP LAN/Docker; crypto.randomUUID does not.
          reservationId: dayScoped
            ? `${terminalId}:${series}:${day}:block-${nanoid()}`
            : `${terminalId}:${series}:block-${nanoid()}`,
          count: NUMBER_BLOCK_SIZE,
          ...(dayScoped ? { scopeId: day } : {}),
        });

        const reserveAndStore = async (pending: PendingNumberReservation) => {
          const range = await reserveNumbers({
            terminalId,
            kind: series,
            count: pending.count,
            reservationId: pending.reservationId,
            ...(dayScoped
              ? { scopeId: day, dayStartUnix: startUnix, dayEndUnix: endUnix }
              : {}),
          });
          await posStore.storeNumberReservations(
            series,
            range.start,
            range.end,
            dayScoped ? day : undefined,
          );
          await posStore.setPendingNumberReservation(series, null);
        };

        let pending = await posStore.getPendingNumberReservation(series);
        if (!pending || (dayScoped && pending.scopeId && pending.scopeId !== day)) {
          pending = newPending();
          await posStore.setPendingNumberReservation(series, pending);
        }

        try {
          await reserveAndStore(pending);
        } catch (error) {
          console.error(`Number refill failed for ${series}; retrying with a new reservation`, error);
          await posStore.setPendingNumberReservation(series, null);
          const retry = newPending();
          await posStore.setPendingNumberReservation(series, retry);
          await reserveAndStore(retry);
        }
      } catch (error) {
        lastError = error;
        console.error(`Number refill gave up for ${series}`, error);
        if (options?.required) throw error;
      }
    }

    // auto_id is gateway-minted on CREATE — no local pool to require.
    if (options?.required && seriesList.includes('invoice')) {
      const invoiceLeft = await posStore.countReservedNumbers(
        'invoice',
        getBusinessDayUnixRange().day,
      );
      if (invoiceLeft === 0) {
        throw lastError instanceof Error
          ? lastError
          : new Error('No reserved invoice numbers after refill — check the gateway');
      }
    }
  }
}

export const terminalSyncService = new TerminalSyncService();

export function getSnapshotTableAllowlist(): readonly string[] {
  return SNAPSHOT_TABLES;
}

export function getCatalogSnapshotTables(): readonly string[] {
  return CATALOG_SNAPSHOT_TABLES;
}

export type { SyncPhase };
