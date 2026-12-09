# 099 — Swing strategy and its watchlist

> Status: **closed**
> Epic: [strategies](../../../../epics/strategies/concept.md), phase 3, candidate spec 4

## Context
The desk has one strategy, day trading (specs 092–098). The epic adds a second one, Swing, on D1 and H1. Its rules:
- It trades with the D1 state only: buys in bullish or strong bullish, sells in bearish or strong bearish.
- It enters at the close of the H1 candle where the fast EMA crosses the slow one with that trend.
- The stop is the day-trading stop, on H1.
- It has two TPs, strong and normal.
- An H1 close beyond the slow EMA closes the trade, once the trade has 2 higher daily lows since the entry.
- One trade per pair; it runs across days with no pause and no From.

This spec builds its backtest: the swing trades of every pair, replayed from the stored candles, kept up to date and recomputed when its settings change. H1 history goes back 3 to 10 months depending on the broker.

## Affected layers
- db · backend

## User stories
- As the operator, I want the swing rules replayed on every pair, so that I can judge the strategy before the engine trades it.
- As the operator, I want its settings (D1 and H1 EMAs, two TPs, spread filter) and its variants (name and pairs), like day trading.
- As the operator, I want every swing trade with its entry, stop, exit and result, and the Stats counting each one on the day it closed.

## Acceptance criteria
- AC 1. WHEN the backend starts THEN a Swing strategy exists with default settings D1 EMA 50/200, H1 EMA 20/50, both TPs Off and spread 2× / 10 min, and a default variant with every cross.
- AC 2. WHEN an H1 candle closes with the fast EMA crossing the slow one in the direction the D1 state allows (D1 state of the last closed day) AND the pair has no open swing trade THEN a trade opens at that close, with its stop at the extreme next to the fast EMA's valley (peak for sells) before the cross and the TP of its D1 case (strong or normal).
- AC 3. WHEN the D1 state does not allow the cross's direction (counter-trend, or no D1 state) THEN no trade opens.
- AC 4. WHEN an open trade's price reaches its stop THEN it closes at -1R; WHEN it reaches its TP (not Off) THEN it closes at the TP.
- AC 5. WHEN an H1 candle closes beyond the slow EMA (below for a buy, above for a sell) AND the trade has at least 2 higher daily lows since its entry day (lower daily highs for a sell) THEN the trade closes at that close; before that, such a close does not close it.
- AC 6. WHEN a cross comes while the pair has an open trade THEN it is ignored.
- AC 7. WHEN a swing trade closes THEN it is stored with pair, broker, direction, D1 case, entry time and price, stop, exit time, price and reason (stop, TP, EMA), R and MFE; an open trade is shown live with its current R.
- AC 8. WHEN the swing EMAs or TPs change THEN the stored swing trades are recomputed from the H1 history, as in spec 097. Unlike day trading, a TP decides when a trade ends and so which later crosses are ignored. The spread filter needs no recompute.
- AC 9. WHEN the API is asked for the swing trades of a range THEN it returns the trades closed in it, every broker, for the Stats; and the open trades with their live state.
- AC 10. WHEN the desk lists strategies THEN Swing does not show yet (the frontend comes in the next spec); its API answers on its own routes.

## Out of scope
- Frontend (next spec: Swing in the desk).
- The engine trading Swing (spec after it).
- Control zones and entries on their break or retest (explored and set aside in the epic).
