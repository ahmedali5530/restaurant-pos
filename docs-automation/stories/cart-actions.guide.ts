import { test, expect } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  addFirstPlainDish,
  loginWithPin,
  openMenuOrdering,
  reloadAppCache,
  resetSession,
  waitForDishes,
} from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture cart hold fire seats copy kot', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await reloadAppCache(page);
  try {
    await openMenuOrdering(page);
    await waitForDishes(page);
    await addFirstPlainDish(page);
  } catch {
    await page.goto('/menu');
    await page.waitForTimeout(1_500);
  }
  await page.waitForTimeout(500);

  const actions = page.getByTestId('cart-seats-or-actions');
  if (await actions.isVisible({ timeout: 10_000 }).catch(() => false)) {
    await highlightAndReady(page, actions);
    await captureLocator(actions, 'cart-hold-fire');
    await clearHighlights(page);
    await captureLocator(actions, 'cart-seats-copy');
  } else {
    await capturePage(page, 'cart-hold-fire', { fullPage: false });
    await capturePage(page, 'cart-seats-copy', { fullPage: false });
  }

  const pay = page.getByTestId('cart-payment');
  if (await pay.isVisible().catch(() => false)) {
    await highlightAndReady(page, pay);
    await captureLocator(pay, 'cart-to-kitchen');
    await clearHighlights(page);
  } else {
    await capturePage(page, 'cart-to-kitchen', { fullPage: false });
  }

  const panel = page.getByTestId('cart-panel');
  if (await panel.isVisible().catch(() => false)) {
    await highlightAndReady(page, panel);
    await capturePage(page, 'cart-actions-overview', { fullPage: false });
    await clearHighlights(page);
  }
});
