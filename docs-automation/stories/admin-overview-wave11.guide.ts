import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openAdminPage, openNavFlyout, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture manage tabs wave11', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await page.waitForTimeout(1_000);

  await openNavFlyout(page, 'nav-admin', 'admin-tab-dishes');
  const tabs = page.getByTestId('nav-flyout');
  await highlightAndReady(page, tabs);
  await capturePage(page, 'admin-tabs-wave11', { fullPage: false });
  await clearHighlights(page);
});
