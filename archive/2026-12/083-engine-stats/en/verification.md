# 083 — Engine stats · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [backend] `GET /engine/stats` | vitest + lint + typecheck + build | `npx vitest run` (394 pass) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pass | `engine/engine-stats.ts`: engine entries of the range (signal day on the candles' clock) with a ticket, joined to their `trades` row by broker and ticket (only closed trades are there); R = fill result over the signal risk; money = profit + swap + commission; the list's `r`/`mfeR` of the same signal; `days` as the watchlist stats. Query validated as `/watchlist/stats`. 4 new tests. | 2 SP | 0.75 SP |
| 2. [frontend] Engine › Stats | lint + build + vitest | `npm run lint` · `npm run build` · `npx vitest run` (20 pass, 3 new) | ✅ pass | `EnginePage` tabs Settings · Stats (`?tab=stats`); `stats/engineStatsMath.ts` (engine and list figures, list R with each account Target, money per account, R per pair); `EngineStatsTiles` (each figure with List and gap); `EngineStats` (range, account, By day / By pair, filters panel on a phone, empty state). `DayRChart` gains optional list ticks; the watchlist stats are unchanged. Money shown per account (no currency in the trades). Checked on production (task 3). | 2 SP | 1.25 SP |

## Close

- Task 3 — validation on production: ✅ validated by the user on 2026-12-07 (the engine traded DEMO that day: 36 trades). Est 0.25 SP · Actual 0.25 SP.
- Task 4 — close and archive: ✅. Est 0.25 SP · Actual 0.25 SP.

**Total**: Est 4.5 SP · Actual 2.5 SP. Calibration: implementation ran at about 50% of the estimate; validation waited for live market data.
