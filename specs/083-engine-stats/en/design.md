# 083 — Engine stats · Design

## backend
- `engine/engine-stats.ts`: `getEngineStats({ from, to, broker })`:
  - engine entries with a ticket whose signal day (`crossAt` on the candles' clock) is in the range, joined to their closed `trades` row by `(broker, ticket)`;
  - per trade: `day`, `broker`, `symbol`, `direction`, `crossAt`, `ticket`, `r` = (close − open, signed by direction, minus nothing) / |signal price − stop| rounded to 2 decimals, `money` = profit + swap + commission;
  - the list's result for the same signal from `watchlist_day_signals` (`r`, `mfeR`), so the frontend applies the account's Target;
  - `days`: the closed watchlist days of the range (as the watchlist stats), so a day without trades still counts.
- `GET /engine/stats?from&to&broker` (validated like `/watchlist/stats`, 400) in `routes/engine.ts`.
- Engine trades still open, or whose trade row has not arrived yet, are left out.

## frontend
- `EnginePage`: the tabs become Settings · Stats (`?tab=stats`).
- `features/engine/stats/EngineStats.tsx`: the watchlist stats layout (filters bar: range, account, By day / By pair), reusing `StatsSummary`, `DayRChart`, `PairRChart` and `statsMath` where they fit; extra tiles: trades, win rate, avg R/trade, money; a "List" row of the same figures and the gap.
- `useEngineStats(range, broker)`; the account's Target comes from `/engine/settings`.

## Risks
- The list's R uses the account's current Target; if the Target changed during the range the comparison is approximate (stated under the figures).
- Money is in each account's currency; with "All" accounts of different currencies the money tile shows per currency.

## Mockup
https://claude.ai/artifact/1EFMqytmHDQB6RCR8a5vMh — approved 2026-12-06.
- Desktop · Engine › Stats by day: filters, tiles with the List value and the gap under each, R per day bars with the list as a tick (sample data).
- Mobile · tiles in two columns, filters in a panel.
- Desktop · no closed engine trades.
