import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openPaymentScreen,
  reloadAppCache,
  resetSession,
} from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture payment points remote skip-receipt', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await reloadAppCache(page);
  try {
    await openPaymentScreen(page);
  } catch {
    await page.goto('/menu');
    await page.waitForTimeout(1_500);
  }
  await page.waitForTimeout(800);

  const types = page.getByTestId('payment-types');
  if (await types.isVisible().catch(() => false)) {
    await highlightAndReady(page, types);
    await captureLocator(types, 'payment-points');
    await clearHighlights(page);
    await captureLocator(types, 'payment-remote');
  } else {
    await capturePage(page, 'payment-points', { fullPage: false });
    await capturePage(page, 'payment-remote', { fullPage: false });
  }

  const finish = page.getByTestId('payment-finish-actions');
  if (await finish.isVisible().catch(() => false)) {
    await highlightAndReady(page, finish);
    await captureLocator(finish, 'payment-skip-receipt');
    await clearHighlights(page);
  } else {
    await capturePage(page, 'payment-skip-receipt', { fullPage: false });
  }

  await capturePage(page, 'payment-wave11-overview', { fullPage: false });
});
