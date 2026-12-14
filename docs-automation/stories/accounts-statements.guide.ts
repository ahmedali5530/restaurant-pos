import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openAccountsPage,
  openAccountsTab,
  resetSession,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture customer and supplier statements', async ({ page }) => {
  test.setTimeout(240_000);
  await resetSession(page);
  await loginWithPin(page);
  await openAccountsPage(page);
  await page.waitForTimeout(1_000);

  await openAccountsTab(page, 'customer-statement');
  await highlightAndReady(page, page.getByTestId('accounts-panel-customer-statement'));
  await capturePage(page, 'accounts-customer-statement', { fullPage: false });
  await clearHighlights(page);

  await openAccountsTab(page, 'supplier-statement');
  await highlightAndReady(page, page.getByTestId('accounts-panel-supplier-statement'));
  await capturePage(page, 'accounts-supplier-statement', { fullPage: false });
  await clearHighlights(page);
});
