# 068 — Day P&L since 23:00 · Design

## Approach
The backend stores each account's equity once per trading day and computes the Day P&L itself from every account message:

`dayPnl = equity − startEquity − Σ(balance operations since the start)`

Alternatives discarded: revaluing each open position at its 23:00 price (needs prices, swaps and conversions per position); reading the start from `balances` (its rows follow the UTC day and are overwritten every minute).

## Database
New table `account_day_starts`: `broker`, `day` (DATE, the Madrid day the trading day ends on), `equity`, `takenAt`; unique `(broker, day)`. Additive migration.

## Backend
- `services/trading-day.ts`: start of the current trading day (last 23:00 Europe/Madrid, with `Intl`, no dependency) and its `day`.
- `store/day-pnl.ts`, one entry per broker:
  - On boot it reads the day's row; while it loads, the value is `null`.
  - At the first pipe account message of a new day it takes the equity at once and inserts it without overwriting; a failed insert is logged and retried.
  - It ignores messages without a valid equity (not finite or ≤ 0).
  - The sum of balance operations is recomputed on boot, on a new start and when a history with changes is stored.
- **Operation times**: the EA sends broker wall time and the backend stores it parsed in the server's time zone. It is converted to a real instant with the broker offset before comparing it with `takenAt` (both rounded down to the minute). Stored data does not change.
- **Contract (WS `account`)**: gains `dayPnl: number | null` (`null` without a live pipe). `closedToday` stays until the new frontend is live, then goes. The EA ↔ backend contract does not change.
- **Deployment day (AC 8)**: a broker with no stored start waits for the next 23:00 and meanwhile sends the present calculation. This transition and `store/closed-today.ts` are removed at the end.

## Frontend
`Accounts.tsx` shows the `dayPnl` of the message instead of computing it. Nothing else changes.

## Mockup
Not needed: no screen, panel or state changes its look; only the figure does.

## Files
`prisma/schema.prisma` and migration · `services/trading-day.ts` · `store/day-pnl.ts` · tests · `index.ts` · `ws/ws.ts` · `features/journal/Accounts.tsx` · `backend/docs/architecture.md` · `.claude/CLAUDE.md`.

## Risks
- A terminal that has lost its broker at 23:00 but keeps sending its last equity fixes that equity as the start.
- A swap charged around 23:00 falls on one side or the other, depending on the second the broker charges it.
- A deposit shows as profit for the seconds until its operation arrives.
- In the old calculation, trades closed in the last part of the broker's previous day could enter today because of the time zone above; it goes away with it.
