# 075 — Watchlist: split view, list day and active entry · Verification

| Task | Mechanism | Commands | Result | Evidence | Est / Actual (SP) |
|---|---|---|---|---|---|
| 1 | vitest + build + real candles | `npm test`, `npm run build`, `npm run lint`, `npm run typecheck`, script through the tunnel (04/12) | ✅ | new tests for `parseDay` and `isActive`; 331 tests pass; 04/12 rebuilt 49 pairs (14 on darwinex), GBPNZD Day R 1.99 = the sum of its 074 detail; 6.4 s with four pairs at a time | 2 / 0.75 |
| 2 | build + lint | `npm run build`, `npx eslint src/features/watchlist src/shared/ui/Data` | ✅ (visual check in production, task 3) | Day selector (not remembered), past-day list over REST, caption `Day dd/mm from HH:00 · … · live / at 23:00 close`, detail opened on the list day, split 2/3 · 1/3 with two scrolls on desktop, `StatusDot` gains an orange pulsing `active` state | 3 / 0.75 |

## Close

- Task 3 — validation on production: ✅ validated by the user on 2026-12-07 (the engine traded DEMO that day: 36 trades). Est 0.5 SP · Actual 0.5 SP.
- Task 4 — close and archive: ✅. Est 0.25 SP · Actual 0.25 SP.

**Total**: Est 5.75 SP · Actual 2.25 SP. Calibration: implementation ran at about 30% of the estimate; validation waited for live market data.
