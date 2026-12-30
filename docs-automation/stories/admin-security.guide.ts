import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openAdminPage, openAdminTab, openNavFlyout, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture admin security alerts', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await page.waitForTimeout(1_000);

  await openNavFlyout(page, 'nav-admin');
  const tab = page.getByTestId('admin-tab-security_alerts');
  if (!(await tab.isVisible({ timeout: 8_000 }).catch(() => false))) {
    await capturePage(page, 'admin-security-alerts', { fullPage: false });
    return;
  }

  await openAdminTab(page, 'security_alerts');
  await highlightAndReady(page, page.getByTestId('admin-panel-security_alerts'));
  await capturePage(page, 'admin-security-alerts', { fullPage: false });
  await clearHighlights(page);
});
