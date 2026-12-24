# POSR design system

This file is the visual and motion spec for the existing product. It records the incumbent look and the consistency rules for the next polish pass. `AGENTS.md` still wins on stack, components, palette names, and i18n.

Do not invent a new brand, font pairing, or marketing layout. Keep brand presets, semantic tokens, built-in inputs, and all locales.

## Product

Restaurant POS used all day on desktop, tablet, and phone. Screens are operational: menu, cart, kitchen, payment, orders, inventory, reports, settings, self-order. Motion exists to show what opened, closed, or changed. High-frequency till actions stay fast.

## Foundations

**Type.** Body and controls use Urbanist. Headings, titles, and table headers use Quicksand. Digital readouts may use Orbitron.

**Color.** Use semantic tokens only: `canvas`, `surface`, `surface-elevated`, `foreground`, `muted`, `border`, `primary`, `success`, `danger`, `info`, `warning`. Brand presets (`classic`, `ocean`, `forest`, `cream`, `ruby`, `sapphire`, `custom`) rewrite those tokens. Components do not hard-code hex.

**Radius.** Controls and most cards use `rounded-lg` (8px), matching inputs, buttons, and React Select. Settings panels currently use `rounded-xl`. Confirm dialogs and a few tiles use `rounded-2xl`. Target: one card radius, `rounded-lg`, unless a surface is a full-bleed sheet.

**Control height.** Default input, select, and button height is 40px. Large is 48px. Small is 32px.

**Elevation.** Resting cards sit on `surface-elevated` with a light shadow or a 1px `border`. Overlays use the same surface plus a stronger shadow. Do not mix unrelated border, radius, and shadow recipes on the same kind of surface.

## Forms and labels

Inputs are already shared. Labels are not.

Canonical stacked field:

- Wrapper: column, `gap-1` (4px) between label, control, and error
- Label: `.form-label` → `block text-sm font-medium text-foreground mb-1`
- Control: built-in `Input`, `ReactSelect`, Ant Design date/time pickers, textarea
- Error: `text-sm text-danger-500` under the control
- Hint: `text-xs text-muted` under the control

Checkbox, radio, and switch keep an inline label beside the control, still `text-sm font-medium text-foreground`.

Replace bare `<label>`, `block mb-1`, `block mb-2`, `text-sm block mb-2`, and `text-lg font-semibold` field labels with the canonical stacked field. `Input` already renders `.form-label` when `label` is passed. `FormField` does the same for selects and pickers.

## Cards

Use a card when a screen groups one setting, one order, one report block, or one nested editor.

Canonical card:

- Surface: `bg-surface-elevated`
- Radius: `rounded-lg`
- Padding: `p-5` for settings and forms, `p-3` or `p-4` for dense POS tiles
- Edge: `border border-border` **or** `shadow`, not a new mix per screen
- Title: Quicksand / existing heading styles, then body in Urbanist
- Inner fields use the canonical stacked field

Order cards, kitchen tiles, and menu tiles may stay denser, but they should share radius, surface, and title treatment with settings cards.

Do not wrap every table row or filter in a card.

## Motion

Target feel: smooth, short, and the same on every overlay. Enter uses ease-out. Exit is slightly faster and uses ease-in. No bounce, no genie, no 300ms zoom on routine dialogs.

| Token | Value | Use |
|---|---|---|
| `--motion-fast` | 120ms | Hover, press, tooltip, dropdown/popover |
| `--motion-base` | 160ms | Modal, confirm, catalog prompt |
| `--motion-panel` | 180ms | Sidebar flyout, inbox drawer, overlay backdrop |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Enter |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | Exit |

**Dropdowns and popovers.** Fade plus 4px slide from the trigger. 120ms in, 100ms out. Scale from the trigger, not from the center of the screen.

**Modals and confirms.** Backdrop fades in 160ms. Dialog fades and scales from 0.98 to 1. Same timing on close, reversed. Bottom sheets slide up 180ms.

**Sidebars and drawers.** Nav flyout and inbox slide from their edge in 180ms. Backdrop fades with them.

**Buttons.** Keep the existing 100ms press scale. Do not add extra hover bounce.

**Do not animate.** Keyboard shortcuts, rail navigation between main POS screens, table sorting, cart quantity ticks, and anything used constantly during a rush.

**Reduced motion.** Keep the existing `prefers-reduced-motion` collapse. Overlays still appear and disappear; they skip travel and scale.

Today the shared `Modal` has enter/exit animations commented out, so dialogs pop. `Popover` uses 200/150ms. Delete confirm uses 300/200ms zoom. Nav flyout and inbox appear with no motion. Dropdown does not use the animated `Popover`. That mismatch is the first motion fix.

## Overlay chrome

Modals, confirms, popovers, dropdowns, flyouts, and the inbox share:

- `bg-surface-elevated`, `text-foreground`, `border-border`
- `rounded-lg` on floating panels
- Backdrop `rgb(0 0 0 / 0.5)` for modals, slightly lighter for drawers if needed
- Close control in the same corner and size

## Implementation order

1. Add motion tokens and apply them to `Modal`, confirm, `Popover`, `Dropdown`, React Select menus, nav flyout, and inbox.
2. Normalize labels through `.form-label` / `FormField` on settings forms and filters.
3. Align card radius, padding, and edge treatment, starting with settings cards and form sections.
4. Sweep leftover one-off overlays and labels.

Verify Menu, a settings form, a modal, a dropdown, the nav flyout, inbox, payment, and Arabic RTL after each step. Translate any new copy in every locale. Update `src/whats-new/releases.ts` when the polish ships.

## Out of scope for this pass

New palettes, new fonts, Framer Motion, replacing React Aria or React Select, redesigning Menu/cart layout, and marketing-page motion.
