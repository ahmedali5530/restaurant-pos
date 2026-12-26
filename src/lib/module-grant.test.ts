import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  canUseStoredModuleGrant,
  clearModuleGrants,
  closeModuleGrantBoot,
  grantCoversModule,
  hasModuleGrant,
  MODULE_GRANT_TTL_MS,
  resetModuleGrantBootForTests,
  scheduleModuleGrantBootClose,
  storeModuleGrant,
} from '@/lib/module-grant.ts';

describe('grantCoversModule', () => {
  it('matches only the same module', () => {
    expect(grantCoversModule('admin', 'admin')).toBe(true);
    expect(grantCoversModule('admin', 'admin.users')).toBe(false);
    expect(grantCoversModule('admin.users', 'admin')).toBe(false);
    expect(grantCoversModule('admin.users', 'admin.roles')).toBe(false);
    expect(grantCoversModule('admin.dishes', 'admin.dishes.create')).toBe(false);
    expect(grantCoversModule('reports', 'reports.sales_dashboard')).toBe(false);
    expect(grantCoversModule('inventory.purchases', 'inventory')).toBe(false);
    expect(grantCoversModule('reports.sales_dashboard', 'reports.sales_dashboard')).toBe(true);
  });
});

describe('module grants', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
    clearModuleGrants();
    resetModuleGrantBootForTests();
  });

  afterEach(() => {
    clearModuleGrants();
    resetModuleGrantBootForTests();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('allows a granted module until the TTL expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
    storeModuleGrant('reports.sales_dashboard');
    expect(hasModuleGrant('reports.sales_dashboard')).toBe(true);
    expect(hasModuleGrant('reports')).toBe(false);

    vi.setSystemTime(new Date(Date.now() + MODULE_GRANT_TTL_MS + 1));
    expect(hasModuleGrant('reports.sales_dashboard')).toBe(false);
  });

  it('lets a newly loaded tab consume a grant, then stops using grants for later visits', () => {
    vi.useFakeTimers();
    expect(canUseStoredModuleGrant()).toBe(true);
    const cancel = scheduleModuleGrantBootClose();
    expect(canUseStoredModuleGrant()).toBe(true);
    cancel();
    scheduleModuleGrantBootClose();
    vi.runAllTimers();
    expect(canUseStoredModuleGrant()).toBe(false);
    closeModuleGrantBoot();
    expect(canUseStoredModuleGrant()).toBe(false);
  });
});
