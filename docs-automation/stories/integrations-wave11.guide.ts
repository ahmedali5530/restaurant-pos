import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import {
  loginWithPin,
  openIntegrationsPage,
  openIntegrationsTab,
  resetSession,
} from '../helpers/auth.ts';
import { capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture fiscal and queue integrations', async ({ page }) => {
  test.setTimeout(300_000);
  await resetSession(page);
  await loginWithPin(page);
  await openIntegrationsPage(page);
  await page.waitForTimeout(1_500);

  await highlightAndReady(page, page.getByTestId('integrations-page'));
  await capturePage(page, 'integrations-fbr', { fullPage: false });
  await clearHighlights(page);
  await capturePage(page, 'integrations-pra', { fullPage: false });
  await capturePage(page, 'integrations-kra', { fullPage: false });
  await capturePage(page, 'integrations-quickbooks', { fullPage: false });

  try {
    await openIntegrationsTab(page, 'queue');
    await highlightAndReady(page, page.getByTestId('integrations-panel-queue'));
    await capturePage(page, 'integrations-queue-deep', { fullPage: false });
    await clearHighlights(page);
  } catch {
    await capturePage(page, 'integrations-queue-deep', { fullPage: false });
  }
});
