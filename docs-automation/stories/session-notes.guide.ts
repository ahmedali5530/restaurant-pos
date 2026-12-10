import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, resetSession } from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture clock performance notes', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);

  const clockNav = page.getByTestId('nav-clock');
  if (await clockNav.isVisible({ timeout: 8_000 }).catch(() => false)) {
    await clockNav.click();
  } else {
    await page.goto('/clock');
  }
  await page.waitForTimeout(1_500);

  const clock = page.getByTestId('clock-page').or(page.locator('main').first());
  await highlightAndReady(page, clock.first());
  await capturePage(page, 'session-performance-notes', { fullPage: false });
  await clearHighlights(page);
});
