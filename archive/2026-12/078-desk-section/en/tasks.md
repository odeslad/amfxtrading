# 078 — Desk section · Tasks

Each task is one conventional commit. The project must build after every task. Frontend only; deployed when the user asks.

- [x] 1. [frontend] `DeskPage` with its side list and phone list/back, `/desk/<part>` routes, old addresses redirected with their options, main menu Journal · Chart · Desk · Settings with `IconDesk` · **Verify:** `npm run lint` + `npm run build` + local check (desktop and phone width): menu, each part, back button, reload, `/watchlist?tab=stats`, `/schemas`, `/notebook` with its options · **Est:** 2.5 SP
- [x] 2. [infra] Push `master` (frontend deploy) and **validate on production**: the menu has four entries; Desk opens Watchlist on desktop and the list on a phone; each part works as before; old bookmarks land in Desk · **Verify:** manual (user validation) · **Est:** 0.25 SP
- [x] 3. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 3 SP
