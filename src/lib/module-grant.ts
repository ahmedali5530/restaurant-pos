const STORAGE_KEY = 'posr-module-grants';

/** Long enough for report generate / inventory print to open a new tab. */
export const MODULE_GRANT_TTL_MS = 60_000;

type GrantMap = Record<string, number>;

const memoryStore = new Map<string, string>();

const readRaw = (): string | null => {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(STORAGE_KEY);
    }
  } catch {
    // Private mode or blocked storage — fall through to memory.
  }
  return memoryStore.get(STORAGE_KEY) ?? null;
};

const writeRaw = (value: string) => {
  memoryStore.set(STORAGE_KEY, value);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, value);
    }
  } catch {
    // Keep the in-memory copy when persistence is unavailable.
  }
};

const readGrants = (): GrantMap => {
  const raw = readRaw();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as GrantMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeGrants = (grants: GrantMap) => {
  writeRaw(JSON.stringify(grants));
};

const prune = (grants: GrantMap, now: number): GrantMap => {
  const next: GrantMap = {};
  for (const [module, expiresAt] of Object.entries(grants)) {
    if (typeof expiresAt === 'number' && expiresAt > now) {
      next[module] = expiresAt;
    }
  }
  return next;
};

/** Parent covers children; a child grant also covers its parent section. */
export const grantCoversModule = (granted: string, required: string): boolean => {
  if (!granted || !required) return false;
  return granted === required
    || required.startsWith(`${granted}.`)
    || granted.startsWith(`${required}.`);
};

export const storeModuleGrant = (module?: string, ttlMs = MODULE_GRANT_TTL_MS) => {
  if (!module) return;
  const now = Date.now();
  const grants = prune(readGrants(), now);
  grants[module] = now + ttlMs;
  writeGrants(grants);
};

export const hasModuleGrant = (module?: string): boolean => {
  if (!module) return false;
  const now = Date.now();
  const grants = prune(readGrants(), now);
  writeGrants(grants);
  return Object.keys(grants).some((granted) => grantCoversModule(granted, module));
};

export const clearModuleGrants = () => {
  memoryStore.delete(STORAGE_KEY);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
};
