# 111 — Day, Week and Month P&L when a new account is connected · Design

## Approach
The stored day starts (`account_day_starts`) gain the account number, and the P&L store works per broker **and** number. A start, a period start and a snapshot fallback are only ever read for the number the terminal is reporting, so another account under the same broker name is invisible to the calculation. The pipe's `account` message already carries `number` (State EA, `BuildAccountJson`), so the EA does not change.

The opening deposit is a timing problem: the backend takes the first start of a new account from the pipe (every second) and reads `history.json`, where the opening deposit is, up to a few seconds later. The first start an account ever stores therefore stays **open for 2 minutes**: balance operations stored in that time belong to the start, not to the period.

## Per layer

### db
Hand-written migration on `account_day_starts`:
- `number integer NOT NULL DEFAULT 0`.
- Backfill: each row takes the `number` of the broker's `balances` row with the latest `day` not after its own `day` (the earliest one if there is none before). A row of a broker without snapshots keeps 0.
- The unique key `(broker, day)` becomes `(broker, number, day)`.

`balances` and `balance_operations` do not change.

### backend
- `store/day-pnl.ts`
  - `update(broker, number, equity)` and `peek(broker, number, equity)`. The entry of a broker remembers its number; a different number discards the entry and the resolved week and month and starts again from `load`. A number that is not a positive integer gives `{ day: null, week: null, month: null }`.
  - `DayPnlDb`: `load`, `insert`, `firstStart` and `hasStartBefore` take the number; `snapshotEquity(broker, number, day)` only answers a `balances` row with that number. New `settle(broker, number, day, operations)` rewrites the `operations` of one start.
  - First start of an account: when `save` stores a start and the account has no earlier start (`hasStartBefore` with that day), the entry is marked open until `takenAt` + 2 min. While it is open, `adopt` and `refreshOperations` copy the current operations sum into `startOperations` and persist it with `settle`. A restart inside the 2 minutes sees it again from `takenAt` and the missing earlier start. After 2 minutes operations count as today (specs 068 and 069). A week or month read while the start was being settled is discarded and read again, and a settle that fails is retried on the next reading.
  - Week and month need no rule of their own: with no start and no snapshot of that number before the period, they resolve to the account's first start, whose `operations` is the settled value.
  - The sum of operations stays per broker. It is only used as a difference between two instants, so operations of an older account under the same name cancel out.
- `index.ts`: `dayPnlNow` passes `account.number` from the pipe and from `account.json`.
- The `account` WS message does not change.

### Production data
- The backfill gives today's FTMO start number 1420832358; its `operations` was already corrected by hand on 17 Dec 2026 (100 000). With no other row or snapshot of that number, Week and Month start from it (AC 8).
- A broker that has always reported one number keeps matching its rows (AC 7). Before the deploy one query lists the brokers with more than one `number` in `balances`; each of them is reviewed with the user.

## Data flow
EA pipe `account { equity, number }` → `dayPnl.update(broker, number, equity)` → WS `account { dayPnl, weekPnl, monthPnl }` → Accounts. `history.json` → `syncBalanceOperations` → `dayPnl.refreshOperations` (settles an open first start).

## Alternatives considered
- **Recognise the opening deposit by its comment** ("Initial account balance"): simple, but the text is the broker's and differs between brokers; a broker with another wording fails silently.
- **Add the account number to `balance_operations` and ignore the first operation of each account**: exact, but `history.json` does not say which account an entry belongs to, so it needs an EA change and a backfill of the table.

## Risks
- A deposit or withdrawal made in the first 2 minutes after an account connects for the first time is taken as part of its start and does not show in the P&L of that day.
- A broker whose `balances` snapshots mix two numbers before the deploy gets its older starts assigned by day, so the starts of each account go to its own number. FTMO is the known case; any other is found by the query above.
- A terminal that reports number 0 (not logged in) shows "—" until it reports a real number.
- The EA ↔ backend contract does not change.
