import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openAdminPage, openAdminTab, openNavFlyout, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture admin availability', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await page.waitForTimeout(1_000);

  await openNavFlyout(page, 'nav-admin');
  const tab = page.getByTestId('admin-tab-availability');
  if (!(await tab.isVisible({ timeout: 8_000 }).catch(() => false))) {
    await capturePage(page, 'admin-availability', { fullPage: false });
    return;
  }

  await openAdminTab(page, 'availability');
  await highlightAndReady(page, page.getByTestId('admin-panel-availability'));
  await capturePage(page, 'admin-availability', { fullPage: false });
  await clearHighlights(page);
});
