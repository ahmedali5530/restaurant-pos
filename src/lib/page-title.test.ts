import {describe, expect, it} from 'vitest';
import type {TFunction} from 'i18next';
import {isBareChromePath, resolvePageTitle} from '@/lib/page-title.ts';

const t = ((key: string, options?: {ns?: string}) => `${options?.ns ?? 'navigation'}:${key}`) as TFunction;

describe('resolvePageTitle', () => {
  it('skips Menu and print or generated report pages', () => {
    expect(resolvePageTitle('/menu', t)).toBeNull();
    expect(isBareChromePath('/menu')).toBe(true);
    expect(resolvePageTitle('/inventory/print/purchase/doc:1', t)).toBeNull();
    expect(resolvePageTitle('/reports/sales-dashboard', t)).toBeNull();
  });

  it('uses navigation labels for leaf screens', () => {
    expect(resolvePageTitle('/orders', t)).toBe('navigation:sidebar.orders');
    expect(resolvePageTitle('/settings', t)).toBe('navigation:sidebar.settings');
    expect(resolvePageTitle('/reports', t)).toBe('navigation:sidebar.reports');
  });

  it('uses the nested child label for section pages', () => {
    expect(resolvePageTitle('/inventory/items', t)).toBe('inventory:tabs.items');
    expect(resolvePageTitle('/admin/dishes', t)).toBe('admin:tabs.dishes');
    expect(resolvePageTitle('/hr/dashboard', t)).toBe('hr:tabs.dashboard');
  });
});
