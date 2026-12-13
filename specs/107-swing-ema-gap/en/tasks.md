# 107 — Swing EMA gap filter · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (with its migration) first and alone; frontend when its pipeline has finished.

- [x] 1. [db] Add the nullable `strategy_settings.emaGapMin` and `emaGapMax` to the schema, with the hand-written migration · **Verify:** `prisma generate` + `npm run build` + `prisma migrate diff` against production shows exactly the two columns · **Est:** 0.25 SP
- [x] 2. [backend] The EMA gap filter: both settings through the store and the `PUT` validation (null or above 0, Max not below Min), `emaGap` and the entry check in the swing rules with the pair's pip size, the limits in `swingKey` only when set, the recompute on change and the legend line · **Verify:** vitest (swing rules, swing store, strategies route) + lint + typecheck + build · **Est:** 1.25 SP
- [ ] 3. [frontend] The EMA gap section in the Swing settings panel (two number fields in pips, empty = no limit, validation, confirm), as in the mockup · **Verify:** `npm run build` + lint · **Est:** 0.75 SP
- [ ] 4. [infra] Push `master` (backend deploy first and alone; frontend after it) and **validate on production**: after the deploy the swing trades are the same and no recompute starts; Desk › Watchlist › Swing settings shows the EMA gap section with both fields empty; setting Min asks for confirmation, recomputes with progress, the legend names the limit and the trades from crosses under it are gone (the USDJPY buy of 26-Nov with Min 2); setting Max does the same on the other side; 0 and a Max below Min are refused; emptying both restores the previous trades and removes the legend line; Day trading has no EMA gap section · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 3 SP
