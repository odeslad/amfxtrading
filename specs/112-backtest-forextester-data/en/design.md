# 112 — Forex Tester history in Backtest · Design

## Approach

The history goes into the existing `candles` table under the broker name `forextester`. Backtest already asks for candles by broker name, pair and timeframe (`GET /candles`), finds the first and last candle the same way for Random, and saved sessions do not check the broker against `brokers.json`. So nothing in the replay changes: the work is loading the candles well, showing the name only in Backtest and keeping it out of the two background jobs that list brokers from `candles`.

No schema change and no new dependency.

## What was checked before designing

- **Time convention.** Stored candles carry the broker's wall clock as if it were UTC. FTMO's stored H1 candle of 6 July 2026 08:00 (open 1.1433, high 1.14332, low 1.14229, close 1.14237) is the file's 05:00 GMT line (1.14328, 1.14332, 1.14228, 1.14235); FTMO's 19 January 2026 09:00 is the file's 07:00 GMT. Stored time = GMT + 3 h in summer, + 2 h in winter.
- **Shape of the brokers' higher timeframes.** FTMO stores H4 at 00, 04, 08, 12, 16 and 20, D1 at 00:00 from Monday to Friday, and W1 on the Sunday at 00:00 that starts the week.
- **The files.** `five/eurusd_5m.csv` 871 723 candles, `five/eurusd_15m.csv` 290 623, `five/eurusd_1h.csv` 72 665; all with 5 decimals, no line with high below low or outside open and close.

## Backend

### `src/services/forextester.ts` (new, pure functions, tested)

- `parseLine(line)` → `{ symbol, time (GMT ms), open, high, low, close }`; throws on a line that is not a candle (wrong column count, bad date or time, non-numeric price, high below low). The header line is skipped by the caller.
- `brokerOffsetHours(gmtMs)` → 3 while New York is on daylight time (second Sunday of March 07:00 GMT to first Sunday of November 06:00 GMT), 2 otherwise. Stored time = GMT + that offset.
- `aggregate(h1, timeframe)` builds H4, D1 and W1 from the H1 candles already in stored time: H4 groups by 4 hour block from 00:00, D1 by date, W1 by week and is stored on the Sunday at 00:00 before its Monday. Open of the first hour, close of the last, highest high, lowest low. A group is kept whatever its number of hours (short Fridays and holidays exist at the brokers too).

### `scripts/load-forextester.ts` (new)

`npx tsx --env-file=.env scripts/load-forextester.ts <folder>` (default `../data/forextester/five`). Planned to run from a PC through `scripts/db-tunnel.ps1`; in task 5 the tunnel dropped under 1.26 million rows, so it runs **on the server**, with the CSV files copied to `C:\amfxtrading\data\forextester\five` (ignored by git, kept by the deploy) and the SSH session kept open while it runs: a process started from a session dies with it.

1. Reads `<pair>_5m.csv`, `<pair>_15m.csv` and `<pair>_1h.csv` of each pair found in the folder; a missing one of the three stops the load before writing.
2. Converts times, builds H4, D1 and W1 from H1.
3. In **one transaction** (timeout raised to 15 minutes): deletes the `forextester` candles of that pair and inserts the six timeframes in batches of 5 000. A failure leaves what was there.
4. Prints per timeframe the number of candles and the first and last date.

About 1.26 million rows for EURUSD.

### `src/services/data-providers.ts` (new)

`DATA_PROVIDERS = ['forextester']` and `isDataProvider(broker)`. (Planned as `src/config/data-providers.ts`; `src/config.ts` is a file, so it lives with the services.) Used in:

- `swing/swing-store.ts` › `swingPairs()` and `watchlist/watchlist.ts` › `replayPairsOfDay()`: the two places that list brokers from `candles`. Without this, Swing and the stored watchlist days would compute a `forextester` EURUSD.
- `watchlist/watchlist-store.ts` › `candleDaysSince()` (found in task 3): it lists the days that have M5 candles. On a first fill, or if the stored days were ever emptied, the provider's history would make it replay every day back to 2015.
- `routes/symbols.ts` › `GET /symbols/spread`: for a data provider it answers the average spread of that pair on the first broker of `brokers.json` that has one (`null` if none), instead of looking for ticks the provider never has.

`GET /symbols` without `broker` already answers the pairs of every broker together; EURUSD is there anyway, so it needs no change.

### Not touched

`GET /candles`, `/backtest-sessions`, `/health`, `/balances`, Settings › Data (`candle_sync` rows exist only for brokers of `brokers.json`), the sync watcher (it deletes candles only for its own broker).

## Frontend

`features/backtest/BacktestPage.tsx`:

- The broker list is today the brokers of `/balances` that are visible. After it, the page asks `GET /symbols?broker=forextester`; if the answer has pairs, `forextester` is added at the end of the list. No candles, no entry (AC 10).
- The name lives in one constant (`BACKTEST_PROVIDER`) in `features/backtest/`.
- Pairs, date, Random, spread, sessions panel: unchanged. The sessions panel already opens a session only if its broker is in that list, so `forextester` sessions open and the rest behave as today.

Nothing else in the frontend lists `forextester`: Charts, Journal and the rest take their brokers from `/balances` or the WebSocket.

## Mockup

The only visible change is one more line in the broker selector of the Backtest bar (desktop only; Backtest has no mobile version). The user approved it without a mockup (19 Dec 2026): `forextester` is one more option of the selector, drawn like the real brokers.

## Data flow

CSV files (PC) → loader → `candles` (broker `forextester`) → `GET /candles` → Backtest. No EA, pipe, bridge file or WebSocket message is involved; the EA ↔ backend contract does not change.

## Files

| Layer | File |
|---|---|
| backend | `src/services/forextester.ts` + test (new) · `scripts/load-forextester.ts` (new) · `src/services/data-providers.ts` (new) · `src/swing/swing-store.ts` · `src/watchlist/watchlist.ts` · `src/watchlist/watchlist-store.ts` · `src/store/spreads.ts` · `src/routes/symbols.ts` · `docs/architecture.md` |
| frontend | `src/features/backtest/BacktestPage.tsx` (+ a constant) |
| repo | `.gitignore` (`data/forextester/`) · `.claude/CLAUDE.md` |

## Risks

- **Winter–summer change.** The offset rule is taken from two days, one of each season. The loader's verification compares stored `forextester` H1 candles with FTMO's on the weeks of the four changes that fall inside FTMO's history (November 2025, March 2026, and the European ones of October 2025 and March 2026, when Europe and New York are one hour apart): highs and lows must fall on the same hours.
- **Missing Sunday evening.** Until June 2026 the first two or three hours of each week are not in the files, so the first D1 and H4 of those weeks lack them and Monday's open is a little later than at a broker. Accepted (out of scope).
- **Another list of brokers from `candles` appears later.** Any new code that lists brokers from `candles` must skip data providers; noted in `architecture.md`.
- **Size.** `candles` grows by about 1.26 million rows. The loader runs once, outside market-sensitive work; the insert goes through the tunnel in batches.
- **Old script.** `scripts/import-histdata.ts` loads third-party history into real brokers, against today's rule (candles only from MT4). It is not used here; removing it is left for the user to decide.
