# 083 — Engine stats · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [backend] `GET /engine/stats` | vitest + lint + typecheck + build | `npx vitest run` (394 pass) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pass | `engine/engine-stats.ts`: engine entries of the range (signal day on the candles' clock) with a ticket, joined to their `trades` row by broker and ticket (only closed trades are there); R = fill result over the signal risk; money = profit + swap + commission; the list's `r`/`mfeR` of the same signal; `days` as the watchlist stats. Query validated as `/watchlist/stats`. 4 new tests. | 2 SP | 0.75 SP |
