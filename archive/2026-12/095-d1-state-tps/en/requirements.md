# 095 — D1 state and a TP per case

> Status: **closed**
> Epic: [Strategies](../../../../epics/strategies/concept.md), phase 2, candidate specs 1 + 3 (the TP is applied in the browser, so the backend and the panel ship together; configurable EMAs and the recompute are spec 096)

## Context
Today every Day trading signal closes at the variant's Target (or by its stop, the next signal or 22:45 when Off). The user wants the TP to belong to the strategy and to depend on the daily trend: a signal with the D1 trend or against it, in a normal or a strong trend, takes one of four TPs. The variant keeps only its name, working hours (From) and pairs. The strategy's settings get their own panel, apart from the variants.

## Affected layers
- db · backend · frontend

## User stories
- As the operator, I want each signal to know the D1 state of its pair, so that I see whether it goes with or against the daily trend.
- As the operator, I want four TPs in the strategy settings, so that the watchlist and the engine close each trade by its case.
- As the operator, I want the strategy settings in their own panel, confirmed before saving, so that I don't change every account and the backtest by mistake.

## Acceptance criteria
- AC 1. WHEN a signal is found THEN it carries the D1 state of its pair from the last closed day: close above the EMA 50 and 200 = strong bullish; above the 50 only = bullish; below the 50 (even above the 200) = bearish; below both = strong bearish. With fewer D1 candles than the slow EMA needs, the state is unknown.
- AC 2. WHEN a signal's case is read THEN it is **with, strong** (buy in strong bullish, sell in strong bearish), **with, normal** (buy in bullish, sell in bearish), **counter, normal** (buy in bearish, sell in bullish) or **counter, strong** (buy in strong bearish, sell in strong bullish). An unknown state takes the **with, normal** TP.
- AC 3. WHEN the strategy settings are read THEN they hold four TPs (Off, 1, 1.5, 2, 2.5, 3 R…, the watchlist's target options), one per case, all Off at first (today's behaviour).
- AC 4. WHEN the watchlist, its Stats, the signal detail and the engine compute a result or place a TP THEN they use the TP of the signal's case; the engine logs the case with the entry.
- AC 5. WHEN a variant is read or saved THEN it no longer has a Target.
- AC 6. WHEN the stored watchlist days are read THEN each signal carries its D1 state (filled in for the days stored before this spec).
- AC 7. WHEN the watchlist shows a pair THEN its row shows the D1 state of that pair (strong bullish, bullish, bearish, strong bearish, or — when unknown).
- AC 8. WHEN the user opens the strategy settings THEN they open in their own panel from a button next to the strategy selector (pause, spread filter, the four TPs; D1 EMAs shown as 50 / 200); the variants panel keeps name, From and pairs only.
- AC 9. WHEN a strategy setting is changed THEN a confirmation names its effect (every engine account and the backtest) before saving; cancelling keeps the old value.

## Out of scope
- Configurable EMAs (D1, H1, M5) and rebuilding the watchlist on a change: spec 096.
- The Swing strategy.
