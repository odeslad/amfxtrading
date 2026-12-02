# 069 — Week and Month P&L, and Accounts columns · Design

## Approach
Week and Month P&L reuse spec 068: the same formula and the stored day starts of `account_day_starts`. No new table for the starts. The period's start is the stored start of its first trading day (or the first stored afterwards in the period). Before spec 068 there are no starts, so the current week and month take the equity of the daily snapshot (`balances`) once. The hidden columns are one more field of the display settings.

## Per layer

### db
- `settings_display.hiddenAccountColumns text[] NOT NULL DEFAULT '{}'`: keys of the Accounts columns turned off. Additive migration written by hand.

### backend
- `services/trading-day.ts`: `tradingWeekAt(ms)` and `tradingMonthAt(ms)` give the Madrid day of the period's first trading day (Monday; day 1) as a UTC midnight, with the instant it starts (23:00 Madrid of the day before).
- `store/day-pnl.ts` grows a period start per broker for `week` and `month`, next to the day one:
  - Resolved when the day entry becomes ready (start, restart, rollover): the first `account_day_starts` row of the broker with `day` between the period's first day and today → its `equity`, `takenAt`, `operations`.
  - If that row is later than the period's first day AND the broker has no row before the period (spec 068 did not exist yet), the start is the `balances` row of the broker for the UTC day before the period's first day (the snapshot taken around 23:00–01:00 Madrid): `equity`, `takenAt` = the period's start instant, `operations` = sum of the balance operations from 48 h before that instant up to it.
  - No start → `null`.
  - Each period keeps its own `operations` sum (same 48 h window rule as the day), refreshed by `refreshOperations` with the day one.
  - `update`/`peek` return `{ day, week, month }`; each is `equity − start − (operations − startOperations)` or `null`.
- `index.ts` / `ws.ts`: the `account` message gains `weekPnl` and `monthPnl` next to `dayPnl`; `null` while the pipe is not live. Additive: older frontends ignore them.
- `routes/settings.ts`: `display.hiddenAccountColumns` read and saved like `hiddenBrokers`; validated as a list of known column keys without `broker` (unknown keys → 400).

### frontend
- `Accounts.tsx`: `livePnl` keeps `{ day, week, month }` per broker; columns `weekPnl` and `monthPnl` after `dayPnl`, coloured and sortable like it. The visible columns are filtered with `hiddenAccountColumns` from the display settings already loaded for the page (`useDisplaySettings`).
- `AccountCard.tsx`: Week and Month P&L fields after Day P&L; a field whose column is off is not drawn. The summary row (Broker, Tr. / Or., P&L) always stays.
- Settings: new **Journal** section ("Accounts columns") with a `Section` and one `Toggle` per column in two columns on desktop, one on mobile; Broker is always on and disabled, so at least one column stays. Saved with the existing autosave of the display settings.
- A shared list of the Accounts column keys and labels (`features/journal/accountColumns.ts`) is used by the table, the cards and Settings.

## Data flow
EA pipe `account` → `dayPnl.update` (day, week, month) → WS `account { dayPnl, weekPnl, monthPnl }` → Accounts. Settings → `PUT /settings` (`display.hiddenAccountColumns`) → Accounts reads it on load and when the settings change.

## Mockup
https://claude.ai/artifact/DyKjdAdxWq69jt824vojbc — artboards: Accounts · desktop, Accounts · mobile (opened card), Settings › Journal · desktop, Settings › Journal · mobile.

## Risks
- The snapshot start of this week and this month is taken at a different moment than 23:00 (the UTC day ends at 01:00 Madrid): the figure may be off by what the open positions moved in those hours, only until the next week and month.
- A broker whose first stored start in the period is late (offline on Monday) counts the week from that start: what happened before it is not counted.
- The EA ↔ backend contract does not change.
