# 079 — Engine log · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [db] `engine_events` | generate + build + diff against production | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (production through the tunnel) | ✅ pass | The diff lists only `engine_events` and its two indexes (`at desc`, `broker, at desc`). Migration `20261206160000_engine_events`. | 0.5 SP | 0.25 SP |
| 2. [backend] Engine events | vitest + lint + typecheck + build | `npx vitest run` (381 pass) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pass | `engine/engine-events.ts`: record (log line + row + WS listener, never throws), list (broker, `before` id, limit 1–200), prune older than 30 days (on start and hourly, with `FEATURE_WS_BROADCAST`). The engine records `open`, `place`, `fill`, `cancel`, `close`, `done`, `skip`, `reject`, `fail` with a readable detail (side, lots, prices at the pair's digits, ticket, reason); a close no longer adds a second `done` line. `PUT /engine/settings` records a `settings` event; `GET /engine/events`; WS `engine_event`. 7 new tests. | 2 SP | 1 SP |
| 3. [frontend] Engine log | lint + build + vitest + local check | `npm run lint` · `npm run build` · `npx vitest run src/features/engine` (2 pass) · local on 5174 against 3001 | ✅ pass | The Log section loads under the settings, with the account filter and the empty state. Saving locally was refused because the local `brokers.json` has no DEMO; the live `settings` line is checked in production (task 4). | 2 SP | 1.5 SP |

## Close

- Task 4 — validation on production: ✅ validated by the user on 2026-12-07 (the engine traded DEMO that day: 36 trades). Est 0.25 SP · Actual 0.25 SP.
- Task 5 — close and archive: ✅. Est 0.25 SP · Actual 0.25 SP.

**Total**: Est 5 SP · Actual 3.25 SP. Calibration: implementation ran at about 61% of the estimate; validation waited for live market data.
