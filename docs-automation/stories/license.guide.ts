import { test, expect } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openLicenseScreen,
  openSettings,
  resetSession,
} from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture license settings and screen', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openSettings(page);

  const card = page.getByTestId('settings-card-license');
  if (await card.isVisible({ timeout: 10_000 }).catch(() => false)) {
    await card.scrollIntoViewIfNeeded();
    await highlightAndReady(page, card);
    await captureLocator(card, 'license-settings');
    await clearHighlights(page);
    await captureLocator(card, 'settings-license');
  }

  await openLicenseScreen(page);
  await expect(page.getByTestId('license-screen')).toBeVisible({ timeout: 30_000 });
  await highlightAndReady(page, page.getByTestId('license-screen'));
  await capturePage(page, 'license-screen', { fullPage: false });
  await clearHighlights(page);
});
