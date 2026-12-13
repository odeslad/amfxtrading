# 106 — Swing stop placement and MAE

> Status: **closed**
> Epic: [strategies](../../../epics/strategies/concept.md)
> Parent: [099-swing-watchlist](../../../archive/2026-12/099-swing-watchlist/en/requirements.md)

## Context
A swing trade's stop is fixed by one rule, inherited from day trading and applied to the H1 candles: find the last valley of the fast H1 EMA before the entry cross (peak, for a sell) and put the stop at the lowest low (highest high) of the five H1 candles centred on it: the valley's candle, the two before and the two after, never past the entry candle. The operator wants to choose where the stop goes from the strategy's settings. This spec adds a second placement, on the fast EMA's own value at that valley, and a setting to pick between the two. To judge a placement the operator needs each trade's MAE (how far the price went against it), which swing does not compute today: this spec adds it.

## Affected layers
- db · backend · frontend

## User stories
- As the operator, I want to choose where the swing stop is placed from the Swing settings, so that I can compare placements without a code change.
- As the operator, I want each swing trade's MAE next to its MFE, so that I can see whether a closer stop would have been hit.
- As the operator, I want the swing trades recomputed when I change it, so that the watchlist and Stats show the strategy with the chosen stop.

## Acceptance criteria
- AC 1. WHEN the Swing settings panel opens THEN it shows a **Stop** control with two options: **Candle** (the lowest low, or highest high, of the five H1 candles centred on the fast EMA's valley or peak, today's rule) and **EMA** (the fast H1 EMA's value at that valley or peak).
- AC 2. WHEN the setting has never been changed THEN it is **Candle** and every swing trade is the same as before this spec.
- AC 3. WHEN the operator changes the option and confirms THEN the setting is saved and every swing trade is recomputed with it, with the same progress and reload as a change of the EMAs (specs 099 and 100).
- AC 4. WHEN the option is **EMA** THEN a signal's stop is the fast H1 EMA's value at its last valley (peak) before the entry cross, after the previous cross; with no turn in that stretch, the EMA's lowest (highest) value in it. A signal whose stop is not beyond the entry price is skipped, as today.
- AC 5. WHEN the desk shows the Swing rules legend THEN it names the stop placement in use.
- AC 6. WHEN a swing trade is shown THEN it carries its **MAE**: the furthest the price went against the entry before reaching its MFE, in R, with day trading's definition (spec 075). It is the last column of the Open and Closed tables, a field of the mobile cards and a row of the trade detail, after the MFE.
- AC 7. WHEN this spec is deployed THEN the swing trades are recomputed once so that every one has its MAE.
- AC 8. WHEN Day trading is selected THEN its settings panel has no Stop control and its signals keep today's stop.

## Out of scope
- The MAE in the swing Stats.
- A stop placement per variant (side-by-side comparison in Stats).
- Other placements (margin in pips or ATR, daily lows, the slow EMA) and moving the stop after the entry.
- The stop of day trading.
- The engine trading Swing (spec 103).
