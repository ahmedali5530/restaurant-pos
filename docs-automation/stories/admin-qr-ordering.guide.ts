import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openAdminPage, openAdminTab, openNavFlyout, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture admin QR ordering', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  try {
    await openAdminPage(page);
    await page.waitForTimeout(1_000);
    await openNavFlyout(page, 'nav-admin');
    const tab = page.getByTestId('admin-tab-qr_ordering');
    if (await tab.isVisible({ timeout: 8_000 }).catch(() => false)) {
      await openAdminTab(page, 'qr_ordering');
      await highlightAndReady(page, page.getByTestId('admin-panel-qr_ordering'));
    } else if (await page.getByTestId('admin-page').isVisible().catch(() => false)) {
      await highlightAndReady(page, page.getByTestId('admin-page'));
    }
  } catch {
    /* degrade: still write a page shot for assemble fallback */
  }
  await capturePage(page, 'admin-qr-ordering', { fullPage: false });
  await clearHighlights(page);
});
