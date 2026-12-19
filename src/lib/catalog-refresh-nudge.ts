import { Tables } from '@/api/db/tables.ts';
import {
  CATALOG_REFRESH_NUDGE_KEY,
  DEFAULT_CATALOG_REFRESH_NUDGE,
  type CatalogRefreshNudgeValues,
} from '@/api/model/catalog_refresh_nudge.ts';
import type { Setting } from '@/api/model/setting.ts';
import { toRecordId } from '@/lib/utils.ts';

export const CATALOG_REFRESH_APPLIED_KEY = 'posr-catalog-refresh-applied';
export const CATALOG_REFRESH_DEFERRED_KEY = 'posr-catalog-refresh-deferred';

export type CatalogRefreshNudgeDb = {
  query: (sql: string, params?: Record<string, unknown>) => Promise<unknown[][]>;
  merge: (id: unknown, data: Record<string, unknown>) => Promise<unknown>;
  create: (table: string, data: Record<string, unknown>) => Promise<unknown>;
};

export type CatalogRefreshNudgeState = {
  remoteVersion: number;
  appliedVersion: number | null;
  deferredVersion: number;
  pending: boolean;
  promptOpen: boolean;
  refreshing: boolean;
};

export type CatalogRefreshNudgeDecision = {
  firstSeen: boolean;
  pending: boolean;
  shouldPrompt: boolean;
  nextApplied: number | null;
};

type Listener = (state: CatalogRefreshNudgeState) => void;

const listeners = new Set<Listener>();

let initiatorVersion: number | null = null;

let state: CatalogRefreshNudgeState = {
  remoteVersion: 0,
  appliedVersion: null,
  deferredVersion: 0,
  pending: false,
  promptOpen: false,
  refreshing: false,
};

function readStoredNumber(key: string): number | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(key);
  if (raw == null || raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function writeStoredNumber(key: string, value: number): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(key, String(value));
}

export function readAppliedCatalogRefreshVersion(): number | null {
  if (state.appliedVersion != null) return state.appliedVersion;
  return readStoredNumber(CATALOG_REFRESH_APPLIED_KEY);
}

export function readDeferredCatalogRefreshVersion(): number {
  if (state.deferredVersion) return state.deferredVersion;
  return readStoredNumber(CATALOG_REFRESH_DEFERRED_KEY) ?? 0;
}

export function evaluateCatalogRefreshNudge(input: {
  remoteVersion: number;
  appliedVersion: number | null;
  deferredVersion: number;
}): CatalogRefreshNudgeDecision {
  const remoteVersion = Number.isFinite(input.remoteVersion) ? input.remoteVersion : 0;
  const deferredVersion = Number.isFinite(input.deferredVersion) ? input.deferredVersion : 0;

  if (input.appliedVersion == null) {
    return {
      firstSeen: true,
      pending: false,
      shouldPrompt: false,
      nextApplied: remoteVersion,
    };
  }

  const pending = remoteVersion > input.appliedVersion;
  return {
    firstSeen: false,
    pending,
    shouldPrompt: pending && remoteVersion > deferredVersion,
    nextApplied: pending ? input.appliedVersion : Math.max(input.appliedVersion, remoteVersion),
  };
}

function emit(): void {
  for (const listener of listeners) {
    listener(state);
  }
}

function setState(patch: Partial<CatalogRefreshNudgeState>): void {
  const next = { ...state, ...patch };
  if (
    next.remoteVersion === state.remoteVersion
    && next.appliedVersion === state.appliedVersion
    && next.deferredVersion === state.deferredVersion
    && next.pending === state.pending
    && next.promptOpen === state.promptOpen
    && next.refreshing === state.refreshing
  ) {
    return;
  }
  state = next;
  emit();
}

function hydrateFromStorage(): void {
  state = {
    ...state,
    appliedVersion: readStoredNumber(CATALOG_REFRESH_APPLIED_KEY),
    deferredVersion: readStoredNumber(CATALOG_REFRESH_DEFERRED_KEY) ?? 0,
  };
}

hydrateFromStorage();

export function getCatalogRefreshNudgeState(): CatalogRefreshNudgeState {
  return state;
}

export function subscribeCatalogRefreshNudge(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export function setCatalogRefreshRefreshing(refreshing: boolean): void {
  setState({ refreshing });
}

export function markCatalogRefreshInitiator(version: number): void {
  initiatorVersion = version;
  markCatalogRefreshApplied(version);
}

export function observeCatalogRefreshNudge(remoteVersion: number): CatalogRefreshNudgeDecision {
  const appliedVersion = readAppliedCatalogRefreshVersion();
  const deferredVersion = readDeferredCatalogRefreshVersion();
  const decision = evaluateCatalogRefreshNudge({
    remoteVersion,
    appliedVersion,
    deferredVersion,
  });

  if (decision.firstSeen && decision.nextApplied != null) {
    writeStoredNumber(CATALOG_REFRESH_APPLIED_KEY, decision.nextApplied);
    initiatorVersion = null;
    state = { ...state, appliedVersion: decision.nextApplied };
    setState({
      remoteVersion,
      appliedVersion: decision.nextApplied,
      deferredVersion,
      pending: false,
      promptOpen: false,
    });
    return decision;
  }

  if (initiatorVersion != null && remoteVersion <= initiatorVersion) {
    setState({
      remoteVersion,
      appliedVersion: readAppliedCatalogRefreshVersion(),
      deferredVersion,
      pending: false,
      promptOpen: false,
    });
    return { ...decision, pending: false, shouldPrompt: false };
  }

  const pending = decision.pending;
  const promptOpen = pending && (state.promptOpen || decision.shouldPrompt);
  setState({
    remoteVersion,
    appliedVersion,
    deferredVersion,
    pending,
    promptOpen,
  });
  return decision;
}

export function deferCatalogRefreshNudge(): void {
  const version = state.remoteVersion;
  writeStoredNumber(CATALOG_REFRESH_DEFERRED_KEY, version);
  const applied = readAppliedCatalogRefreshVersion();
  setState({
    deferredVersion: version,
    pending: applied == null ? false : state.remoteVersion > applied,
    promptOpen: false,
  });
}

export function openCatalogRefreshPrompt(): void {
  if (!state.pending) return;
  setState({ promptOpen: true });
}

export function closeCatalogRefreshPrompt(): void {
  setState({ promptOpen: false });
}

export function markCatalogRefreshApplied(version?: number): void {
  const applied = version ?? Math.max(state.remoteVersion, readAppliedCatalogRefreshVersion() ?? 0);
  writeStoredNumber(CATALOG_REFRESH_APPLIED_KEY, applied);
  state = { ...state, appliedVersion: applied };
  if (readDeferredCatalogRefreshVersion() <= applied) {
    writeStoredNumber(CATALOG_REFRESH_DEFERRED_KEY, 0);
    state = { ...state, deferredVersion: 0 };
  }
  initiatorVersion = initiatorVersion != null && applied >= initiatorVersion ? null : initiatorVersion;
  setState({
    appliedVersion: applied,
    deferredVersion: readDeferredCatalogRefreshVersion(),
    pending: state.remoteVersion > applied,
    promptOpen: false,
    refreshing: false,
  });
}

export function resetCatalogRefreshNudgeForTests(): void {
  initiatorVersion = null;
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(CATALOG_REFRESH_APPLIED_KEY);
    localStorage.removeItem(CATALOG_REFRESH_DEFERRED_KEY);
  }
  state = {
    remoteVersion: 0,
    appliedVersion: null,
    deferredVersion: 0,
    pending: false,
    promptOpen: false,
    refreshing: false,
  };
  emit();
}

function firstSettingRow(raw: unknown): Setting | undefined {
  const rows = (Array.isArray(raw) ? raw : []) as Setting[];
  return rows[0];
}

export function parseCatalogRefreshNudgeValues(row: Setting | undefined): CatalogRefreshNudgeValues {
  const values = (row?.values ?? {}) as Partial<CatalogRefreshNudgeValues>;
  const version = Number(values.version);
  return {
    version: Number.isFinite(version) ? version : DEFAULT_CATALOG_REFRESH_NUDGE.version,
    requested_at: typeof values.requested_at === 'string' ? values.requested_at : '',
    requested_by: values.requested_by ?? null,
  };
}

export async function fetchCatalogRefreshNudge(
  db: Pick<CatalogRefreshNudgeDb, 'query'>,
): Promise<{ id?: string; values: CatalogRefreshNudgeValues }> {
  const [raw] = await db.query(
    `SELECT * FROM ${Tables.settings} WHERE key = $key AND is_global = true LIMIT 1`,
    { key: CATALOG_REFRESH_NUDGE_KEY },
  );
  const row = firstSettingRow(raw);
  return {
    id: row?.id != null ? String(row.id) : undefined,
    values: parseCatalogRefreshNudgeValues(row),
  };
}

export async function bumpCatalogRefreshNudge(
  db: CatalogRefreshNudgeDb,
  requestedBy: string | null,
): Promise<CatalogRefreshNudgeValues> {
  const current = await fetchCatalogRefreshNudge(db);
  const next: CatalogRefreshNudgeValues = {
    version: current.values.version + 1,
    requested_at: new Date().toISOString(),
    requested_by: requestedBy,
  };

  if (current.id) {
    await db.merge(toRecordId(current.id), {
      values: next,
      is_global: true,
      user: null,
    });
  } else {
    await db.create(Tables.settings, {
      key: CATALOG_REFRESH_NUDGE_KEY,
      is_global: true,
      values: next,
    });
  }

  return next;
}

export function settingRowIsCatalogRefreshNudge(row: unknown): boolean {
  if (!row || typeof row !== 'object') return false;
  return String((row as { key?: unknown }).key ?? '') === CATALOG_REFRESH_NUDGE_KEY;
}
