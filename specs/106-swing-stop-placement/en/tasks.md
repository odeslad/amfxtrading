# 106 — Swing stop placement and MAE · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (with its migration) first and alone; frontend when its pipeline has finished.

- [x] 1. [db] Add `strategy_settings.stopPlacement` (default `candle`) and `swing_trades.maeR` (default 0) to the schema, with the hand-written migration · **Verify:** `prisma generate` + `prisma migrate diff` between the migrations and the schema comes out empty · **Est:** 0.25 SP
- [ ] 2. [backend] Stop placement: `stopPlacement` through the settings store and the `PUT` validation, `stopValley` split out of `signalStop`, the EMA placement in the swing rules, the placement in `swingKey`, the recompute on change and the legend line · **Verify:** vitest (swing rules, watchlist rules unchanged, strategies route) + lint + typecheck + build · **Est:** 1.5 SP
- [ ] 3. [backend] MAE: track it per candle in the swing rules, store it and serve it in `/swing/trades`, `/swing/open` and `swing_open` · **Verify:** vitest (swing rules, swing store, routes) + lint + typecheck + build · **Est:** 0.75 SP
- [ ] 4. [frontend] The Stop section in the Swing settings panel (Segmented, hint, confirm), as in the mockup · **Verify:** `npm run build` + lint · **Est:** 0.5 SP
- [ ] 5. [frontend] The MAE column, card field and detail row, as in the mockup · **Verify:** `npm run build` + lint + vitest (`swingFormat`) · **Est:** 0.5 SP
- [ ] 6. [infra] Push `master` (backend deploy first and alone; frontend after it) and **validate on production**: the deploy recomputes the swing trades once and every trade shows its MAE in tables, cards and detail; Desk › Watchlist › Swing settings shows Stop on Candle and the same trades as before; changing it to EMA asks for confirmation, recomputes with progress, the legend names the EMA placement and the stops of the trades sit on the EMA valley in the detail chart; back to Candle restores the previous trades; Day trading has no Stop section and its signals keep their stops · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 7. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.25 SP
