import {describe, expect, it} from 'vitest';
import type {TFunction} from 'i18next';
import {
  isBareChromePath,
  isUntitledChromePath,
  resolvePageTitle,
  usesShellPadding,
} from '@/lib/page-title.ts';

const t = ((key: string, options?: {ns?: string}) => `${options?.ns ?? 'navigation'}:${key}`) as TFunction;

describe('resolvePageTitle', () => {
  it('skips Menu and print or generated report pages', () => {
    expect(resolvePageTitle('/menu', t)).toBeNull();
    expect(isBareChromePath('/menu')).toBe(true);
    expect(resolvePageTitle('/inventory/print/purchase/doc:1', t)).toBeNull();
    expect(resolvePageTitle('/reports/sales-dashboard', t)).toBeNull();
  });

  it('omits the shell title on operational screens', () => {
    const untitled = [
      '/quick',
      '/orders',
      '/summary',
      '/kitchen',
      '/delivery',
      '/delivery/areas',
      '/order-display',
      '/closing',
      '/reports',
      '/tip-distribution',
      '/settings',
      '/clock',
    ];

    for (const path of untitled) {
      expect(isUntitledChromePath(path)).toBe(true);
      expect(resolvePageTitle(path, t)).toBeNull();
    }
  });

  it('keeps the nested child label for section pages', () => {
    expect(resolvePageTitle('/inventory/items', t)).toBe('inventory:tabs.items');
    expect(resolvePageTitle('/admin/dishes', t)).toBe('admin:tabs.dishes');
    expect(resolvePageTitle('/hr/dashboard', t)).toBe('hr:tabs.dashboard');
  });
});

describe('usesShellPadding', () => {
  it('skips shell padding on screens that already pad themselves', () => {
    expect(usesShellPadding('/orders')).toBe(false);
    expect(usesShellPadding('/closing')).toBe(false);
    expect(usesShellPadding('/summary')).toBe(false);
    expect(usesShellPadding('/kitchen')).toBe(false);
    expect(usesShellPadding('/quick')).toBe(false);
    expect(usesShellPadding('/order-display')).toBe(false);
    expect(usesShellPadding('/menu')).toBe(false);
  });

  it('keeps shell padding on untitled screens that do not pad themselves', () => {
    expect(usesShellPadding('/settings')).toBe(true);
    expect(usesShellPadding('/clock')).toBe(true);
    expect(usesShellPadding('/reports')).toBe(true);
    expect(usesShellPadding('/tip-distribution')).toBe(true);
    expect(usesShellPadding('/delivery/areas')).toBe(true);
    expect(usesShellPadding('/inventory/items')).toBe(true);
  });
});
