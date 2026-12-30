---
name: POSR
description: Restaurant POS visual system for operational screens used all day.
colors:
  canvas: "rgb(212 212 212)"
  surface: "rgb(250 250 250)"
  surface-elevated: "rgb(255 255 255)"
  foreground: "rgb(64 64 64)"
  muted: "rgb(82 82 82)"
  border: "rgb(229 229 229)"
  primary: "rgb(0 70 254)"
  primary-fg: "rgb(255 255 255)"
  success: "rgb(61 229 103)"
  danger: "rgb(244 58 48)"
  info: "rgb(48 198 232)"
  warning: "rgb(255 165 20)"
typography:
  body:
    fontFamily: "Urbanist, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.25
  title:
    fontFamily: "Quicksand, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  label:
    fontFamily: "Urbanist, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  digital:
    fontFamily: "Orbitron, Poppins, sans-serif"
rounded:
  lg: "8px"
  xl: "12px"
  2xl: "16px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "20px"
components:
  button-primary:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
    height: "40px"
  button-primary-filled:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-fg}"
    rounded: "{rounded.lg}"
    height: "40px"
  input:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.muted}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.surface-elevated}"
    rounded: "{rounded.lg}"
    padding: "20px"
---

# POSR design system

This file is the visual and motion spec for the existing product. It records the incumbent look and the consistency rules for the next polish pass. `AGENTS.md` still wins on stack, components, palette names, and i18n.

Do not invent a new brand, font pairing, or marketing layout. Keep brand presets, semantic tokens, built-in inputs, and all locales.

## Overview

**Creative North Star: "The Service Counter"**

Restaurant POS used all day on desktop, tablet, and phone. Screens are operational: menu, cart, kitchen, payment, orders, inventory, reports, settings, self-order. Motion exists to show what opened, closed, or changed. High-frequency till actions stay fast.

**Key Characteristics:**
- Semantic tokens and brand presets, never one-off hex in components
- Urbanist for body and controls, Quicksand for headings
- 40px controls, 8px radius, shared overlay chrome

## Colors

The palette is semantic. Brand presets (`classic`, `ocean`, `forest`, `cream`, `ruby`, `sapphire`, `custom`) rewrite the same tokens for light and dark.

### Primary
- **Primary** (`rgb(0 70 254)`): actions, focus rings, selected controls
- **Primary foreground** (`rgb(255 255 255)`): text on filled primary

### Neutral
- **Canvas** (`rgb(212 212 212)`): app backdrop
- **Surface** (`rgb(250 250 250)`): page background
- **Surface elevated** (`rgb(255 255 255)`): cards, inputs, overlays
- **Foreground** (`rgb(64 64 64)`): body text
- **Muted** (`rgb(82 82 82)`): secondary text and input value
- **Border** (`rgb(229 229 229)`): control and table edges

### Status
- **Success** (`rgb(61 229 103)`), **Danger** (`rgb(244 58 48)`), **Info** (`rgb(48 198 232)`), **Warning** (`rgb(255 165 20)`)

**The Semantic Token Rule.** Components use `canvas`, `surface`, `surface-elevated`, `foreground`, `muted`, `border`, `primary`, `success`, `danger`, `info`, and `warning`. They do not hard-code hex.

## Typography

**Body Font:** Urbanist, sans-serif. **Heading Font:** Quicksand, sans-serif. **Digital Font:** Orbitron for numeric readouts.

### Hierarchy
- **Title** (Quicksand, 18px, semibold): card and page titles
- **Body** (Urbanist, 14px): screens, tables, and controls
- **Label** (Urbanist, 14px, medium): `.form-label`
- **Digital** (Orbitron): clocks, totals, and other numeric readouts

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

## Components

### Buttons
40px tall, 8px radius, Urbanist 14px bold uppercase. Primary is outlined `primary` on `surface-elevated`; filled primary uses `primary` with `primary-fg`. Hover tints primary at 10%. Active scales to 0.9 in 100ms. Disabled is 50% opacity.

### Inputs
Built-in `Input` is 40px, 8px radius, 2px `border`, `surface-elevated` fill, muted value text. Focus uses `primary` border. Disabled and read-only use `surface`.

### Cards
`.card` is `surface-elevated`, 8px radius, 20px padding, light shadow. Dense tiles use 12px padding. Nested cards use a 1px `border` instead of shadow.

### Navigation
The rail and flyout keep existing labels, lock treatment, and manager-approval states. Mini-rail icons show their names on hover.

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

## Do's and Don'ts

### Do:
- **Do** keep brand presets, semantic tokens, built-in inputs, and every locale.
- **Do** use `rounded-lg`, 40px controls, and shared overlay chrome.

### Don't:
- **Don't** invent a new palette, font pairing, or marketing layout.
- **Don't** replace React Aria or React Select, or add Framer Motion.

## Out of scope for this pass

New palettes, new fonts, Framer Motion, replacing React Aria or React Select, redesigning Menu/cart layout, and marketing-page motion.
