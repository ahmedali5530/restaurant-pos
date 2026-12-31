# AI assistant

The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm.

### Open the assistant

1. Sign in on a screen where the assistant widget is allowed.
2. Tap the assistant icon in the app toolbar.
3. The panel opens with chat history, examples, and settings.
4. Use Pin in the panel header to dock the assistant on the page. The dock is 480px wide, 700px when expanded, and fullscreen on smaller screens. Unpin to return to the floating panel.

![AI assistant panel open from the toolbar.](images/en/ai-assistant-panel.png)

*AI assistant panel open from the toolbar.*

### Ask and review answers

Type a question or pick an example prompt. The assistant may call tools; review results before acting.

1. Enter a prompt (e.g. today’s sales, stock on hand, customer statement).
2. Wait for the answer; expand the panel for long responses.
3. If a write proposal appears, review the preview and confirm or reject.
4. Use Settings in the panel to adjust persona or preferences when available.
5. Copy an answer, or export it as an image or PDF. Use the header export menu to save the whole conversation as PDF or Excel.

**Fields**

- **Prompt** — Natural-language request; drives tool selection within your role permissions.
- **Write proposal** — Suggested create/update/delete; only applied after you confirm.
- **Examples** — Starter prompts grouped by category (orders, inventory, accounts, HR).

> _Screenshot pending: `ai-assistant-chat.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_
