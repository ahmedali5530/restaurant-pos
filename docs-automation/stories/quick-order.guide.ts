import { test, expect } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openQuickOrder, resetSession } from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture quick order', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openQuickOrder(page);
  await page.waitForTimeout(1_000);

  await highlightAndReady(page, page.getByTestId('quick-order-screen'));
  await capturePage(page, 'quick-order-overview', { fullPage: false });
  await clearHighlights(page);

  const scan = page.getByTestId('quick-order-scan-status');
  if (await scan.isVisible().catch(() => false)) {
    await highlightAndReady(page, scan);
    await captureLocator(scan, 'quick-order-scan');
    await clearHighlights(page);
  }

  const browse = page.getByTestId('quick-order-browse');
  if (await browse.isVisible().catch(() => false)) {
    await highlightAndReady(page, browse);
    await captureLocator(browse, 'quick-order-browse');
    await clearHighlights(page);
  }

  const cart = page.getByTestId('quick-order-cart');
  await expect(cart).toBeVisible({ timeout: 15_000 });
  await highlightAndReady(page, cart);
  await captureLocator(cart, 'quick-order-cart');
  await clearHighlights(page);
});
