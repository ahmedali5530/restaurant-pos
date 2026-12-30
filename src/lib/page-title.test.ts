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

  it('omits the card title on operational screens', () => {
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
    expect(resolvePageTitle('/loyalty/customers', t)).toBe('loyalty:tabs.customers');
    expect(resolvePageTitle('/loyalty/whatsapp', t)).toBe('loyalty:tabs.whatsapp');
    expect(resolvePageTitle('/loyalty/program', t)).toBe('loyalty:tabs.program');
    expect(resolvePageTitle('/loyalty/groups', t)).toBe('loyalty:tabs.groups');
    expect(resolvePageTitle('/loyalty/campaigns', t)).toBe('loyalty:tabs.campaigns');
    expect(resolvePageTitle('/loyalty/feedback', t)).toBe('loyalty:tabs.feedback');
    expect(resolvePageTitle('/loyalty/reservations', t)).toBe('loyalty:tabs.reservations');
  });
});

describe('usesShellPadding', () => {
  it('skips shell padding on Menu and print or generated report pages', () => {
    expect(usesShellPadding('/menu')).toBe(false);
    expect(usesShellPadding('/inventory/print/purchase/doc:1')).toBe(false);
    expect(usesShellPadding('/reports/sales-dashboard')).toBe(false);
  });

  it('uses the same shell padding on operational and section screens', () => {
    expect(usesShellPadding('/orders')).toBe(true);
    expect(usesShellPadding('/closing')).toBe(true);
    expect(usesShellPadding('/summary')).toBe(true);
    expect(usesShellPadding('/kitchen')).toBe(true);
    expect(usesShellPadding('/quick')).toBe(true);
    expect(usesShellPadding('/order-display')).toBe(true);
    expect(usesShellPadding('/settings')).toBe(true);
    expect(usesShellPadding('/clock')).toBe(true);
    expect(usesShellPadding('/reports')).toBe(true);
    expect(usesShellPadding('/tip-distribution')).toBe(true);
    expect(usesShellPadding('/delivery/areas')).toBe(true);
    expect(usesShellPadding('/inventory/items')).toBe(true);
  });
});
