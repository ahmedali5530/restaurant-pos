import { test, expect } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  closeAllModals,
  loginWithPin,
  openInventoryPage,
  openInventoryTab,
  resetSession,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture inventory units and suppliers', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openInventoryPage(page);
  await page.waitForTimeout(1_000);

  await openInventoryTab(page, 'units');
  await highlightAndReady(page, page.getByTestId('inventory-panel-units'));
  await capturePage(page, 'inventory-units', { fullPage: false });
  await clearHighlights(page);

  const addUnit = page.getByTestId('inventory-add-unit');
  if (await addUnit.isVisible().catch(() => false)) {
    await addUnit.click();
    await page.waitForTimeout(800);
    const modal = page.locator('.react-aria-ModalOverlay').last();
    if (await modal.isVisible().catch(() => false)) {
      await highlightAndReady(page, modal);
      await capturePage(page, 'inventory-unit-form', { fullPage: false });
      await clearHighlights(page);
    }
    await closeAllModals(page);
  }

  await openInventoryTab(page, 'suppliers');
  await highlightAndReady(page, page.getByTestId('inventory-panel-suppliers'));
  await capturePage(page, 'inventory-suppliers', { fullPage: false });
  await clearHighlights(page);

  const addSupplier = page.getByTestId('inventory-add-supplier');
  if (await addSupplier.isVisible().catch(() => false)) {
    await addSupplier.click();
    await page.waitForTimeout(800);
    const modal = page.locator('.react-aria-ModalOverlay').last();
    if (await modal.isVisible().catch(() => false)) {
      await highlightAndReady(page, modal);
      await capturePage(page, 'inventory-supplier-form', { fullPage: false });
      await clearHighlights(page);
    }
    await closeAllModals(page);
  }

  // Cross-link shot for inventory-items chapter
  await openInventoryTab(page, 'items');
  await expect(page.getByTestId('inventory-panel-items')).toBeVisible({ timeout: 30_000 });
  await highlightAndReady(page, page.getByTestId('inventory-panel-items'));
  await capturePage(page, 'inventory-items-master-link', { fullPage: false });
  await clearHighlights(page);
});
