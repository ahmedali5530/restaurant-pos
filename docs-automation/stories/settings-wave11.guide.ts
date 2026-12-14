import { test, expect } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openSettings, resetSession } from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

const WAVE11_CARDS: Array<{ testId: string; files: string[] }> = [
  { testId: 'settings-card-backup-restore', files: ['settings-backup-restore', 'settings-adv-backup'] },
  { testId: 'settings-card-branding', files: ['settings-branding-theme', 'settings-adv-branding'] },
  { testId: 'settings-card-theme', files: ['settings-branding-theme'] },
  { testId: 'settings-card-catalog-sync', files: ['settings-catalog-sync'] },
  { testId: 'settings-card-pos-mode', files: ['settings-pos-mode', 'settings-adv-pos-mode'] },
  { testId: 'settings-card-scale-barcode', files: ['settings-scale-barcode'] },
  { testId: 'settings-card-customer-display', files: ['settings-customer-display'] },
  { testId: 'settings-card-license', files: ['settings-license'] },
  { testId: 'settings-card-number-policy', files: ['settings-adv-number-policy'] },
];

test('capture wave11 settings cards', async ({ page }) => {
  test.setTimeout(360_000);
  await resetSession(page);
  await loginWithPin(page);
  await openSettings(page);
  await expect(page.getByTestId('settings-page')).toBeVisible({ timeout: 30_000 });

  for (const { testId, files } of WAVE11_CARDS) {
    const card = page.getByTestId(testId);
    if (!(await card.isVisible({ timeout: 5_000 }).catch(() => false))) continue;
    await card.scrollIntoViewIfNeeded();
    await highlightAndReady(page, card);
    for (const file of files) {
      await captureLocator(card, file);
    }
    await clearHighlights(page);
  }

  await capturePage(page, 'settings-wave11-overview', { fullPage: true });
});
