# Agent / contributor guide

Project conventions for humans and coding agents. Prefer these over generic React/SQL habits.

## Stack

- **Frontend**: React + TypeScript, Tailwind CSS **v3.x**
- **Database**: SurrealDB **3.x** via `surrealdb.js`
- **Package manager**: **bun** only (never npm or yarn for install/run scripts)
- **UI**: built-in design-system components; Ant Design only for calendar / date / time / datetime / range pickers
- **Icons**: `@phosphor-icons/react` at regular weight. Do not add Font Awesome or another icon set.

## Tailwind

Use the project palette variants: `neutral`, `gray`, `success`, `danger`, `info`, `warning`, `primary`. Check the news / themes section for the canonical class names before inventing new ones.

## Design and skills

Follow **DESIGN.md** for labels, cards, overlays, and motion. Project skills live in `.agents/skills/` (`impeccable`, Emil motion skills, `break-ui`). If a skill suggests a new palette, font, or component library, keep the incumbent system in `AGENTS.md` and `DESIGN.md`.

## React

- Always use built-in components: `Input`, `Radio`, `Switch`, `Checkbox`, `ReactSelect` — not native `<input>` / `<select>` / etc.
- Wrap `Input`, `Switch`, and `Radio` in a `<div>`.
- Use the built-in confirm/alert component — never `window.alert` or `window.confirm`.
- Prefer `any` over `object` for loose typing.
- **Never** put `db` in `useEffect` / `useMemo` / `useCallback` / other `use*` dependency arrays. That causes state resets or infinite loops.

## SurrealDB

- Place `FETCH` at the **end** of the query, even after `LIMIT`.
- When using an id in a query, call existing `toRecordId(id)` — do not redefine it.

## i18n

Translate **every** available locale under `src/locales/`, not English only.

## Features, releases, migrations

- Update `src/whats-new/releases.ts` when shipping user-visible features.
- When adding `.surql` or backfill migration files, register them in `migrations/scripts/run-prod-migrations.cjs`.
- **Large features**: create a git worktree / feature branch — do not build them on `master`.
- **Patches / small fixes**: current checked-out branch is fine.

## Payments / gateways (extra)

- Receive-only or node-URL gateways must treat merchant-supplied URLs as SSRF-sensitive: prefer HTTPS, block private/loopback/link-local and common IPv6 embeddings, refuse redirects.
- Prefer BigInt / string math for crypto amounts; never float for raw ledger units.
- Remote settle paths must dedupe by intent id so poll + Verify cannot double-post a payment.

## Git / PRs

- Do not commit or push unless the user asks.
- Do not force-push `main` / `master`.
- Match existing commit message style; prefer why over what.
