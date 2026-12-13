# 107 — Swing EMA gap filter

> Status: **closed**
> Epic: [strategies](../../../epics/strategies/concept.md)
> Parent: [106-swing-stop-placement](../../../archive/2026-12/106-swing-stop-placement/en/requirements.md)

## Context
A swing trade opens when the fast H1 EMA crosses the slow one in the direction the D1 state allows, however small the cross. With the EMAs flat and tangled they cross by fractions of a pip and each cross opens a trade: the USDJPY buy of 26-Nov-2026 came from a cross of half a pip after a largest separation of 1.6 pips. A read-only replay of the 219 pairs on 2026-12-13 (stop on EMA, TP 3R, 4 647 trades) grouped the trades by the **EMA gap**: the largest distance between the two H1 EMAs from the previous cross to the entry cross. Under 1 pip: 752 trades, −263R, 83 % stopped. 20 pips or more: 785 trades, −256R. Between 2 and 8 pips the average R is positive. This spec lets the operator bound that gap from the strategy's settings.

## Affected layers
- db · backend · frontend

## User stories
- As the operator, I want a minimum EMA gap for a swing entry, so that crosses of flat, tangled EMAs open no trade.
- As the operator, I want a maximum EMA gap, so that a cross after a strong move against the trend opens no trade.
- As the operator, I want the swing trades recomputed when I change either, so that the watchlist and Stats show the strategy with the filter.

## Acceptance criteria
- AC 1. WHEN the Swing settings panel opens THEN it shows an **EMA gap** section with two fields in pips, **Min** and **Max**; an empty field means no limit, and both start empty. A value is a number above 0.
- AC 2. WHEN both are empty THEN every swing trade is the same as before this spec.
- AC 3. The EMA gap of a signal is the largest distance between the fast and the slow H1 EMA, measured on the side against the trade (the fast EMA under the slow one for a buy, over it for a sell), over the candles from the previous cross to the one before the entry cross, in pips (0.01 for a JPY pair, 0.0001 otherwise).
- AC 4. WHEN Min has a value and a signal's EMA gap is below it THEN the signal opens no trade. WHEN Max has a value and the gap is above it THEN the signal opens no trade. A skipped signal leaves the pair free for its next cross.
- AC 5. WHEN the operator changes Min or Max, or empties one, and confirms THEN the setting is saved and every swing trade is recomputed, with the same progress and reload as the other swing settings. A Max below Min is rejected, and so is a value of 0 or less: the limit is removed by emptying the field.
- AC 6. WHEN the desk shows the Swing rules legend THEN it names the limits in use, and nothing about the gap when both are empty.
- AC 7. WHEN Day trading is selected THEN its settings panel has no EMA gap section and its signals are unchanged.

## Out of scope
- A threshold on the valley's depth or on the EMAs' slope.
- The gap in ATR or any unit other than pips.
- Showing each trade's EMA gap in the tables or the detail.
- Ignoring the weekend candles when the server computes the EMAs.
- The engine trading Swing (spec 103).
