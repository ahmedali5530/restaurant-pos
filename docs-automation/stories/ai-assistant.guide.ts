import { test } from '@playwright/test';
import { clearHighlights, highlightAndReady } from '../helpers/highlight.ts';
import { loginWithPin, openAiAssistant, resetSession } from '../helpers/auth.ts';
import { captureLocator, capturePage } from '../helpers/screenshot.ts';

test.describe.configure({ mode: 'serial' });

test('capture AI assistant', async ({ page }) => {
  test.setTimeout(180_000);
  await resetSession(page);
  await loginWithPin(page);

  try {
    await openAiAssistant(page);
  } catch {
    // Widget may be hidden on some builds/roles — capture toolbar area instead
    await capturePage(page, 'ai-assistant-panel', { fullPage: false });
    return;
  }

  const panel = page.getByTestId('ai-assistant-panel');
  await highlightAndReady(page, panel);
  await captureLocator(panel, 'ai-assistant-panel');
  await clearHighlights(page);
  await captureLocator(panel, 'ai-assistant-chat');
});
