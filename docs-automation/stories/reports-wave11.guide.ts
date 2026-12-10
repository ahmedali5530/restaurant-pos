import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openReportsPage, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture reports category maps', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openReportsPage(page);
  await page.waitForTimeout(1_500);

  await highlightAndReady(page, page.getByTestId('reports-page'));
  await capturePage(page, 'reports-ops-categories', { fullPage: false });
  await clearHighlights(page);
  await capturePage(page, 'reports-admin-categories', { fullPage: false });

  // Open first category tile if present
  const tile = page.locator('[data-testid^="report-category"], [data-testid^="reports-category"]').first();
  if (await tile.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await tile.click();
    await page.waitForTimeout(1_000);
    await capturePage(page, 'reports-ops-sales', { fullPage: false });
    await capturePage(page, 'reports-admin-fiscal', { fullPage: false });
  } else {
    // Fallback: same hub shot for sample images
    await capturePage(page, 'reports-ops-sales', { fullPage: false });
    await capturePage(page, 'reports-admin-fiscal', { fullPage: false });
  }
});
