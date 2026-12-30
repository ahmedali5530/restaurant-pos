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

<!-- impeccable:design-map -->
Name: POSR
Colors: primary: primary rgb(0 70 254); neutral: canvas rgb(212 212 212); status: success rgb(61 229 103); primary: primary-fg rgb(255 255 255); neutral: surface rgb(250 250 250) (+7 more in the sidecar)
Fonts: Urbanist (body, label); Quicksand (title); Orbitron (digital)
Icons: Phosphor regular (`@phosphor-icons/react`)
Type sizes: body 14px, title 1.125rem, label 0.875rem
Spacing: sm 8px, md 12px, lg 20px
Radius: lg 8px, xl 12px, 2xl 16px
North Star: "The Service Counter"
Rules:
- The Semantic Token Rule. Components use `canvas`, `surface`, `surface-elevated`, `foreground`, `muted`, `border`, `primary`, `success`, `danger`, `info`, and `warning`.
Don't:
- Don't invent a new palette, font pairing, icon set, or marketing layout.
- Don't replace React Aria or React Select, or add Framer Motion.
Do:
- Do keep brand presets, semantic tokens, built-in inputs, and every locale.
- Do use `rounded-lg`, 40px controls, and shared overlay chrome.
Components (9): Buttons, Inputs, Cards, Navigation, Primary Button, Filled Primary Button, Input, Card, Checkbox
Map: AGENTS.md
Map: src/whats-new/releases.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
