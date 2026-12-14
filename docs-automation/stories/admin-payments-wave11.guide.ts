import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  closeAllModals,
  loginWithPin,
  openAdminPage,
  openAdminTab,
  resetSession,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture points and remote payment type forms', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAdminPage(page);
  await openAdminTab(page, 'payment_types');
  await page.waitForTimeout(800);

  const add = page.getByTestId('admin-add-payment_types');
  if (await add.isVisible().catch(() => false)) {
    await add.click();
    await page.waitForTimeout(1_000);
    const modal = page.locator('.react-aria-ModalOverlay').last();
    if (await modal.isVisible().catch(() => false)) {
      await highlightAndReady(page, modal);
      await capturePage(page, 'admin-payments-points-form', { fullPage: false });
      await clearHighlights(page);
      await capturePage(page, 'admin-payments-remote-form', { fullPage: false });
    }
    await closeAllModals(page);
  } else {
    await capturePage(page, 'admin-payments-points-form', { fullPage: false });
    await capturePage(page, 'admin-payments-remote-form', { fullPage: false });
  }
});
