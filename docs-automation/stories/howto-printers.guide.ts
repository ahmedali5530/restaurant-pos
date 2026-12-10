import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  addFirstPlainDish,
  loginWithPin,
  openAdminPage,
  openAdminTab,
  openMenuOrdering,
  openSettings,
  reloadAppCache,
  resetSession,
  waitForDishes,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('howto printers end-to-end path', async ({ page }) => {
  test.setTimeout(420_000);
  await resetSession(page);
  await loginWithPin(page);

  // Step 1 — Manage printers
  await openAdminPage(page);
  await openAdminTab(page, 'printers');
  await highlightAndReady(page, page.getByTestId('admin-panel-printers'));
  await capturePage(page, 'howto-printers-manage', { fullPage: false });
  await clearHighlights(page);

  // Step 2 — Print settings
  await openAdminTab(page, 'print_settings');
  await highlightAndReady(page, page.getByTestId('admin-panel-print_settings'));
  await capturePage(page, 'howto-printers-print-settings', { fullPage: false });
  await clearHighlights(page);

  // Step 3 — Kitchen attach
  await openAdminTab(page, 'kitchens');
  await highlightAndReady(page, page.getByTestId('admin-panel-kitchens'));
  await capturePage(page, 'howto-printers-kitchen', { fullPage: false });
  await clearHighlights(page);

  // Step 4 — Settings assignment
  await openSettings(page);
  const printersCard = page.getByTestId('settings-card-printers');
  await printersCard.scrollIntoViewIfNeeded();
  await highlightAndReady(page, printersCard);
  await capturePage(page, 'howto-printers-settings', { fullPage: false });
  await clearHighlights(page);

  // Step 5 — Verify FOH
  await reloadAppCache(page);
  try {
    await openMenuOrdering(page);
    await waitForDishes(page);
    await addFirstPlainDish(page);
    await highlightAndReady(page, page.getByTestId('cart-panel'));
    await capturePage(page, 'howto-printers-verify', { fullPage: false });
    await clearHighlights(page);
  } catch {
    await capturePage(page, 'howto-printers-verify', { fullPage: false });
  }
});
