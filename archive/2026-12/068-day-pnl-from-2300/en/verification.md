# 068 — Day P&L since 23:00 · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | prisma generate + migrate diff + backend build | ✅ | 0.25 SP | 0.25 SP |
| 2 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1.25 SP |
$&
$&
$&
| 6 | manual | ✅ | 0.25 SP | 0.25 SP |

## Task 1 — [db] account_day_starts
- `prisma generate` ✅ · `migrate diff` from the committed schema to the new one gives exactly the SQL of the migration ✅ · backend build ✅. Not applied to any database yet.

## Task 2 — [backend] dayPnl
- 13 new tests ✅: 23:00 Madrid in winter, summer, clock-change days and new year; deployment day, rollover, restart, late first reading, invalid equity, failed insert and load, deposits and withdrawals, brokers apart.
- lint ✅ · typecheck ✅ · 289 tests ✅ · build ✅. One earlier run stopped with vitest's "Channel closed" (worker shutdown, no failed test); the repeat passed.
- Not tested with a real pipe or database: production validation.

## Task 3 — [frontend] Accounts
- eslint ✅ · build ✅. Not tested on screen: production validation.

## Task 4 — [infra] deploy and production validation
- Backend deployed alone (`3133405`), then the frontend (`16be6cb`); both pipelines green, every live broker reconnected.
- At 23:00 Madrid (2026-12-01 22:00 UTC) the start of the 9 live brokers was stored; FTMO and solidary isa are offline on purpose and have none.
- demo checked against the database: start equity 8136.81 (with +19.91 floating from positions carried over), a trade closed today −18.54, Profit +85.98 → Day P&L +47.53 = equity 8184.34 − 8136.81. The user accepted the figure since 23:00 over Profit + closed trades (67.44).
- A backend restart keeping the figure is checked with the deploy of task 5.

## Task 5 — [backend] remove closedToday
- `store/closed-today.ts` and its tests removed; `closedToday` leaves the WS `account` message (the frontend no longer read it). The deployment-day transition is gone: a broker without a start for the day takes its first pipe reading, like a broker that was offline at 23:00.
- lint ✅ · typecheck ✅ · 282 tests ✅ · build ✅.
- Deploy green. After the restart no start was taken again: the 9 stored starts were loaded, so the figure kept its value.

## Task 6 — [specs] close
- Backend build ✅ · frontend build ✅. Total: estimated 4.25 SP, actual 2.75 SP. Calibration: backend logic with good unit tests takes about half of the estimate.
- Agreed change: balance operations compared by their sum over 48 h, not by their time (task 2).
- solidary and solidary III have no start: their accounts send equity 0, so they get no Day P&L until they hold money. FTMO and solidary isa are offline; they take their start at their first reading once connected.
