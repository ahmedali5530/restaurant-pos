import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openAdminPage, openAdminTab, openNavFlyout, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture admin catalog publish', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await page.waitForTimeout(1_000);

  await openNavFlyout(page, 'nav-admin');
  const tab = page.getByTestId('admin-tab-catalog_publish');
  if (!(await tab.isVisible({ timeout: 8_000 }).catch(() => false))) {
    // Env-gated — capture Manage overview as graceful degradation
    await highlightAndReady(page, page.getByTestId('admin-page'));
    await capturePage(page, 'admin-catalog-publish', { fullPage: false });
    await clearHighlights(page);
    return;
  }

  await openAdminTab(page, 'catalog_publish');
  await highlightAndReady(page, page.getByTestId('admin-panel-catalog_publish'));
  await capturePage(page, 'admin-catalog-publish', { fullPage: false });
  await clearHighlights(page);
});
