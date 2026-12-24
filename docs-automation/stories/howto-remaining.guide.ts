/**
 * Remaining how-to capture stories (floors, users, remote pay, discounts, QR,
 * closing, tips, delivery, fiscal, inventory production, HR payroll, customer display).
 */
import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openAdminPage,
  openAdminTab,
  openNavFlyout,
  openAdminUsersSubTab,
  openClosingPage,
  openDeliveryPage,
  openHrPage,
  openHrTab,
  openIntegrationsPage,
  openInventoryPage,
  openInventoryTab,
  openSettings,
  openTipDistributionPage,
  reloadAppCache,
  resetSession,
  openMenuOrdering,
  openPaymentScreen,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('howto floors dine-in', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await openAdminTab(page, 'floors');
  await capturePage(page, 'howto-floors-setup', { fullPage: false });
  await openSettings(page);
  await capturePage(page, 'howto-floors-settings', { fullPage: false });
  try {
    await reloadAppCache(page);
    await openMenuOrdering(page);
    await capturePage(page, 'howto-floors-order', { fullPage: false });
  } catch {
    await capturePage(page, 'howto-floors-order', { fullPage: false });
  }
});

test('howto users roles', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  try {
    await openAdminTab(page, 'users');
    await openAdminUsersSubTab(page, 'roles');
  } catch {
    /* continue with page shot */
  }
  await capturePage(page, 'howto-users-role', { fullPage: false });
  try {
    await openAdminUsersSubTab(page, 'users');
  } catch {
    /* ignore */
  }
  await capturePage(page, 'howto-users-user', { fullPage: false });
  await capturePage(page, 'howto-users-login', { fullPage: false });
});

test('howto remote payments', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await openAdminTab(page, 'payment_types');
  await capturePage(page, 'howto-remote-type', { fullPage: false });
  try {
    await reloadAppCache(page);
    await openPaymentScreen(page);
    await capturePage(page, 'howto-remote-pay', { fullPage: false });
  } catch {
    await capturePage(page, 'howto-remote-pay', { fullPage: false });
  }
});

test('howto discounts coupons', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await openAdminTab(page, 'discounts');
  await capturePage(page, 'howto-discounts-rules', { fullPage: false });
  await openAdminTab(page, 'coupons');
  await capturePage(page, 'howto-discounts-apply', { fullPage: false });
});

test('howto qr ordering', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await openNavFlyout(page, 'nav-admin');
  const tab = page.getByTestId('admin-tab-qr_ordering');
  if (await tab.isVisible({ timeout: 8_000 }).catch(() => false)) {
    await openAdminTab(page, 'qr_ordering');
  }
  await capturePage(page, 'howto-qr-config', { fullPage: false });
  await capturePage(page, 'howto-qr-flow', { fullPage: false });
});

test('howto closing cycle', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openSettings(page);
  const cycle = page.getByTestId('settings-card-closing-cycle');
  await cycle.scrollIntoViewIfNeeded();
  await highlightAndReady(page, cycle);
  await capturePage(page, 'howto-closing-settings', { fullPage: false });
  await clearHighlights(page);
  await openClosingPage(page);
  await capturePage(page, 'howto-closing-complete', { fullPage: false });
});

test('howto tips', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await openAdminTab(page, 'users');
  try {
    await openAdminUsersSubTab(page, 'tips_definition');
  } catch {
    /* tips sub-tab may be named differently */
  }
  await capturePage(page, 'howto-tips-define', { fullPage: false });
  try {
    await openTipDistributionPage(page);
  } catch {
    await page.goto('/tip-distribution');
  }
  await capturePage(page, 'howto-tips-distribute', { fullPage: false });
});

test('howto delivery', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  try {
    await openDeliveryPage(page);
  } catch {
    await page.goto('/delivery');
  }
  await page.waitForTimeout(1_500);
  await capturePage(page, 'howto-delivery-config', { fullPage: false });
  await capturePage(page, 'howto-delivery-order', { fullPage: false });
});

test('howto fiscal', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openIntegrationsPage(page);
  await capturePage(page, 'howto-fiscal-config', { fullPage: false });
  try {
    await openNavFlyout(page, 'nav-integrations', 'integrations-tab-queue');
    await page.getByTestId('integrations-tab-queue').click();
    await page.waitForTimeout(800);
  } catch {
    await page.goto('/integrations/queue').catch(() => undefined);
    await page.waitForTimeout(800);
  }
  await capturePage(page, 'howto-fiscal-queue', { fullPage: false });
});

test('howto inventory production', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openInventoryPage(page);
  await openInventoryTab(page, 'recipes');
  await capturePage(page, 'howto-inv-recipe', { fullPage: false });
  await openInventoryTab(page, 'production');
  await capturePage(page, 'howto-inv-production', { fullPage: false });
});

test('howto hr payroll', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);
  await page.goto('/hr').catch(() => undefined);
  await page.waitForTimeout(2_000);
  await capturePage(page, 'howto-hr-hire', { fullPage: false });
  await openNavFlyout(page, 'nav-hr').catch(() => undefined);
  const payrollTab = page.getByTestId('hr-tab-payroll-runs');
  if (await payrollTab.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await payrollTab.click().catch(() => undefined);
    await page.waitForTimeout(1_000);
  } else {
    await openHrTab(page, 'payroll-runs').catch(() => undefined);
  }
  await capturePage(page, 'howto-hr-payroll', { fullPage: false });
});

test('howto customer display', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  try {
    await openSettings(page);
    const card = page.getByTestId('settings-card-customer-display');
    if (await card.isVisible({ timeout: 10_000 }).catch(() => false)) {
      await card.scrollIntoViewIfNeeded();
      await highlightAndReady(page, card);
    }
  } catch {
    /* ignore */
  }
  await capturePage(page, 'howto-cd-settings', { fullPage: false });
  await clearHighlights(page);
  await page.goto('/customer-display').catch(() => undefined);
  await page.waitForTimeout(1_000);
  await capturePage(page, 'howto-cd-paired', { fullPage: false });
});
