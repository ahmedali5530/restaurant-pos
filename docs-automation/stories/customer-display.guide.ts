import { test, expect } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openCustomerDisplay,
  openSettings,
  resetSession,
} from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture customer display settings and screen', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openSettings(page);

  const card = page.getByTestId('settings-card-customer-display');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible({ timeout: 30_000 });
  await highlightAndReady(page, card);
  await captureLocator(card, 'customer-display-settings');
  await clearHighlights(page);
  // Alias used by settings chapter
  await captureLocator(card, 'settings-customer-display');

  await openCustomerDisplay(page);
  await highlightAndReady(page, page.getByTestId('customer-display-screen'));
  await capturePage(page, 'customer-display-screen', { fullPage: false });
  await clearHighlights(page);
});
