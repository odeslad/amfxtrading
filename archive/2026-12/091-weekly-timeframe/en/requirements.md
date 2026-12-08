# 091 — Weekly timeframe (W1)

> Status: **closed**

## Context
The app works with M5, M15, H1, H4 and D1. The user wants the weekly timeframe everywhere D1 is offered today. The timeframe is stored as text, so the database needs no migration; the EA must send and write W1, the backend must accept it and the frontend must offer it.

## Affected layers
- ea · backend · frontend

## User stories
- As a trader, I want a weekly chart with its live candle, its history and its moving averages, so that I can read the larger trend without leaving the app.
- As a trader, I want W1 wherever I choose a timeframe (sync, MA templates, cross alerts, notifications, split layouts), so that it behaves like any other timeframe.

## Acceptance criteria
- AC 1. WHEN the State EA sends a tick THEN it carries the current W1 candle (`w1_time`, `w1_open`, `w1_high`, `w1_low`) and the EA writes `candles_<SYM>_W1.json` like the other timeframes.
- AC 2. WHEN the backend reads `candles_<SYM>_W1.json` THEN it stores the closed W1 candles; WHEN `w1_time` changes in a tick THEN it stores and emits the W1 candle that just closed.
- AC 3. WHEN the chart's timeframe selector opens THEN W1 is offered and shows the history plus the live candle.
- AC 4. WHEN Settings › Data lists a broker THEN W1 has its own row with candles, target (default 1 000), last sync and state, and syncs through the Commands EA.
- AC 5. W1 can be chosen in MA templates (Only on W1), cross alerts, MA notifications and split layouts.
- AC 6. The weekly candle is MT4's own (opens Sunday, broker time); the app does not rebuild it.
- AC 7. Until the new EAs are loaded the app keeps working: W1 just shows no data.

## Out of scope
- Monthly (MN1) or other new timeframes; rebuilding W1 from D1.
