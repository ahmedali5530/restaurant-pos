import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openAdminPage,
  openAdminTab,
  resetSession,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('howto kitchen stations path', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);

  await openAdminTab(page, 'kitchens');
  await highlightAndReady(page, page.getByTestId('admin-panel-kitchens'));
  await capturePage(page, 'howto-kitchen-create', { fullPage: false });
  await clearHighlights(page);

  await openAdminTab(page, 'workflows');
  await highlightAndReady(page, page.getByTestId('admin-panel-workflows'));
  await capturePage(page, 'howto-kitchen-route', { fullPage: false });
  await clearHighlights(page);

  const kitchenNav = page.getByTestId('nav-kitchen');
  if (await kitchenNav.isVisible({ timeout: 8_000 }).catch(() => false)) {
    await kitchenNav.click();
    await page.waitForTimeout(1_500);
  } else {
    await page.goto('/kitchen');
    await page.waitForTimeout(1_500);
  }
  await capturePage(page, 'howto-kitchen-board', { fullPage: false });
});
