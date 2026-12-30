import {describe, expect, it} from 'vitest';
import {resolveRouteModule} from '@/routes/route-modules.ts';

describe('resolveRouteModule', () => {
  it('maps leaf screens and leaves clock ungated', () => {
    expect(resolveRouteModule('/menu')).toBe('menu');
    expect(resolveRouteModule('/quick')).toBe('menu');
    expect(resolveRouteModule('/orders')).toBe('orders');
    expect(resolveRouteModule('/settings')).toBe('settings');
    expect(resolveRouteModule('/reports')).toBe('reports');
    expect(resolveRouteModule('/clock')).toBeUndefined();
  });

  it('maps nested section children to tab modules', () => {
    expect(resolveRouteModule('/admin')).toBeUndefined();
    expect(resolveRouteModule('/admin/users')).toBe('admin.users');
    expect(resolveRouteModule('/admin/dishes')).toBe('admin.dishes');
    expect(resolveRouteModule('/admin/printers')).toBe('admin.printers');
    expect(resolveRouteModule('/admin/automation_rules')).toBe('admin.automation_rules');
    expect(resolveRouteModule('/inventory')).toBeUndefined();
    expect(resolveRouteModule('/inventory/items')).toBe('inventory.items');
    expect(resolveRouteModule('/delivery/areas')).toBe('delivery.areas');
    expect(resolveRouteModule('/accounts/chart-of-accounts')).toBe('accounts.chart_of_accounts');
    expect(resolveRouteModule('/hr/dashboard')).toBe('hr.dashboard');
    expect(resolveRouteModule('/integrations/providers')).toBe('integrations.providers');
    expect(resolveRouteModule('/loyalty')).toBeUndefined();
    expect(resolveRouteModule('/loyalty/customers')).toBe('loyalty.customers');
    expect(resolveRouteModule('/loyalty/whatsapp')).toBe('loyalty.whatsapp');
    expect(resolveRouteModule('/loyalty/program')).toBe('loyalty.program');
    expect(resolveRouteModule('/loyalty/groups')).toBe('loyalty.groups');
    expect(resolveRouteModule('/loyalty/campaigns')).toBe('loyalty.campaigns');
    expect(resolveRouteModule('/loyalty/feedback')).toBe('loyalty.feedback');
    expect(resolveRouteModule('/loyalty/reservations')).toBe('loyalty.reservations');
  });

  it('requires inventory for print URLs and does not treat print as a tab', () => {
    expect(resolveRouteModule('/inventory/print/purchase/doc:1')).toBe('inventory');
    expect(resolveRouteModule('/inventory/print')).toBeUndefined();
  });

  it('maps report URLs to the same modules as the reports picker', () => {
    expect(resolveRouteModule('/reports/sales-dashboard')).toBe('reports.sales_dashboard');
    expect(resolveRouteModule('/reports/customer-analytics')).toBe('reports.customer_analytics');
    expect(resolveRouteModule('/reports/audit')).toBe('reports.changefeed');
    expect(resolveRouteModule('/reports/labor-dashboard')).toBe('reports.labor_dashboard');
  });

  it('does not invent a module for unknown section children', () => {
    expect(resolveRouteModule('/admin/not-a-tab')).toBeUndefined();
  });
});
