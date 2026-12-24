import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  clearModuleGrants,
  grantCoversModule,
  hasModuleGrant,
  MODULE_GRANT_TTL_MS,
  storeModuleGrant,
} from '@/lib/module-grant.ts';

describe('grantCoversModule', () => {
  it('matches the same module, children, and parent sections', () => {
    expect(grantCoversModule('admin', 'admin')).toBe(true);
    expect(grantCoversModule('admin', 'admin.users')).toBe(true);
    expect(grantCoversModule('admin.users', 'admin')).toBe(true);
    expect(grantCoversModule('admin.users', 'admin.roles')).toBe(false);
    expect(grantCoversModule('reports', 'reports.sales_dashboard')).toBe(true);
    expect(grantCoversModule('inventory.purchases', 'inventory')).toBe(true);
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
  });

  afterEach(() => {
    clearModuleGrants();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('allows a granted module until the TTL expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
    storeModuleGrant('reports.sales_dashboard');
    expect(hasModuleGrant('reports.sales_dashboard')).toBe(true);

    vi.setSystemTime(new Date(Date.now() + MODULE_GRANT_TTL_MS + 1));
    expect(hasModuleGrant('reports.sales_dashboard')).toBe(false);
  });
});
