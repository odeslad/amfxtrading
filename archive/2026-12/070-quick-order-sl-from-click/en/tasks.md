# 070 — Quick orders: stop loss from the chart click · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: backend (pushed alone) → frontend.

- [x] 1. [backend] `parseQuickOrders` no longer requires a stop loss in pips for Risk % or a TP in R · **Verify:** vitest + lint + typecheck + build · **Est:** 0.5 SP
- [x] 2. [frontend] `lib/quickOrders.ts`: `slFromClick`, `buildQuickOrder` with `slPrice` (market entry, side check, TP in R from the click), `quickOrdersError` aware of the mode · **Verify:** vitest (if the lib has tests) + `npm run build` · **Est:** 1.5 SP
- [x] 3. [frontend] Chart menu in SL-from-click mode (one quick item by side, no Quick at, hint with pips) wired through `ChartPage`/`ChartSlot`; Settings › Quick orders disables the SL in pips with its note · **Verify:** `npm run build` + local check against the mockup · **Est:** 2 SP
- [ ] 4. [infra] Push `master` (backend alone first; frontend when the user asks) and **validate on production**: with a Risk % preset, right click below the price offers only Quick buy with that SL, above only Quick sell, inside the spread none; the confirmation shows the SL and the lots per broker; Settings shows the SL in pips disabled with its note; with a fixed-lot preset everything works as before · **Verify:** manual (user validation) · **Est:** 0.75 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 5 SP
