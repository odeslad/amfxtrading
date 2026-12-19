# 112 — Forex Tester history in Backtest

> Status: **closed**

## Context

Backtest (specs 108, 109 and 110) replays the candles of a real broker, so a session can only go back as far as that broker's history: the depth its MT4 gave when it was synchronised (spec 049). The user has EURUSD history exported from Forex Tester in `data/forextester/five/` — three CSV files with 5 decimal prices (5 minutes, 15 minutes and 1 hour) from 1 January 2015 to 30 November 2026 — and wants to practise on those years.

The history is loaded as a data provider of its own, shown as one more broker **only in Backtest**. The candles of the real brokers stay as they are: they still come only from MT4.

What the files look like (checked on the real files):

- One header line and then `EURUSD,20150101,2200,1.21038,1.21059,1.21036,1.21043,78850000` (ticker, date, time, open, high, low, close, volume).
- Times are GMT. Against the stored FTMO candles the same hour is 3 hours later in summer and 2 in winter (6 July 2026 05:00 GMT is FTMO 08:00; 19 January 2026 07:00 GMT is FTMO 09:00), with prices equal to the fourth or fifth decimal.
- The parent folder `data/forextester/` holds the same history with 4 decimals plus 4 hour, daily and weekly files. They are not used: 4 decimals are one pip, and those three files cut the day at GMT midnight (a short Sunday candle), while the brokers close the day at 17:00 New York and have no Sunday candle.
- Until June 2026 the files have no Sunday evening hours: those weeks start on Monday 00:00 GMT, two or three hours after the brokers' week.

## Affected layers

- backend · frontend

## User stories

- As the operator, I want to pick the Forex Tester history as a broker in Backtest, so that I can practise on years my brokers do not have.
- As the operator, I want its charts to cut the days like my brokers do, so that the daily chart I read in Backtest is the one I read when trading.
- As the operator, I want that history to stay out of the rest of the app, so that it is never taken for a real broker.

## Acceptance criteria

- AC 1. WHEN the loader runs on `data/forextester/five/` THEN the EURUSD candles of M5, M15, H1, H4, D1 and W1 are stored under the broker name `forextester`, and the candles of every other broker are left untouched.
- AC 2. WHEN the candles are stored THEN their time follows the same convention as the brokers' candles (opening time in broker time), so a `forextester` chart and a real broker chart of the same day show the same hours.
- AC 3. WHEN the H4, D1 and W1 candles are stored THEN they are built from the 1 hour file with the brokers' cut (day closing at 17:00 New York, no Sunday candle), not taken from 4 hour, daily and weekly files.
- AC 4. WHEN the loader runs again THEN it replaces the `forextester` candles of that pair and ends with the same candles (no duplicates); IF it fails halfway THEN the candles it had before stay.
- AC 5. WHEN the loader finishes THEN it prints, per timeframe, the number of candles stored and the first and last date; a line it cannot read stops the load with the file and line number.
- AC 6. WHEN the user opens Backtest THEN `forextester` appears in the broker selector after the real brokers, with EURUSD as its pair, and a date (typed or Random) can be any date with candles in the visible charts and the step, back to January 2015.
- AC 7. WHEN a session uses `forextester` THEN stepping, positions, pending orders, drawings, saving and reopening work as with a real broker.
- AC 8. WHEN a position is opened on `forextester` THEN its spread is the one Backtest would use for EURUSD on a real broker; IF no real broker gives one THEN the session behaves as it does today for a pair without ticks.
- AC 9. WHEN the user is anywhere outside Backtest (Charts, Positions, Orders, Accounts, Settings, Stats, Notebook, Watchlist, Swing, Engine) THEN `forextester` does not appear, and `GET /health` does not report it.
- AC 10. WHEN `forextester` has no candles (the loader never ran) THEN it does not appear in Backtest.

## Out of scope

- Other pairs: only EURUSD has files. The loader takes the pair from the files, so another pair is loaded later the same way.
- Uploading the files from the app: the load is a script run by hand.
- Mixing sources in one chart (a real broker continued backwards with Forex Tester candles).
- Filling the Sunday evening hours the files do not have.
- Ticks, spread history and volume of the provider.
- Committing the CSV files to git (150 MB): `data/forextester/` is ignored.
