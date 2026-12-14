import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openClosingPage, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture closing QR section', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);
  await openClosingPage(page);
  await page.waitForTimeout(1_000);

  await highlightAndReady(page, page.getByTestId('closing-page'));
  await capturePage(page, 'closing-qr-section', { fullPage: false });
  await clearHighlights(page);
});
