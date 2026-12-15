# 108 — Candle replay

> Status: **closed**
> Epic: [manual-backtesting](../../../../epics/manual-backtesting/concept.md), candidate spec 1

## Context
The operator wants to review past market days as they happened: see the chart at a chosen instant, with nothing later in sight, and move forward candle by candle. Today the only way is to scroll the live chart back, which shows the future. This spec delivers the new Backtest section with the replay itself: broker, pair, date, start time, step timeframe, forward and back, and one or two synchronised charts. Fictitious positions, the notebook, saved sessions and drawings come in the next specs of the epic.

## Affected layers
- frontend

## User stories
- As an operator, I want to place the chart on a past date and time with nothing later visible, so that I read the market as I would have read it then.
- As an operator, I want to jump to a random date, so that I practise on days I did not choose.
- As an operator, I want to move forward and back one candle at a time, so that I watch the day develop at my own pace.
- As an operator, I want two charts in different timeframes showing the same instant, so that I keep the context of the higher timeframe while I step in the lower one.

## Acceptance criteria

### Section
- AC 1. WHEN the user opens the menu on desktop THEN there is a Backtest entry that opens a section with the charts and, below them, the backtesting bar.
- AC 2. WHEN the user is in the section THEN they choose a broker and one of its active pairs; the pair applies to every chart of the section.
- AC 3. WHEN no date has been loaded THEN the charts area shows an empty state that asks to load a date.

### Bar
- AC 4. The bar holds: date, random button, start time, step timeframe (M5, M15, H1, H4, D1), back and forward buttons, and the current instant (date and time).
- AC 5. WHEN the user changes the broker, the pair, the start time or the step timeframe THEN the value is remembered on that device for the next visit.
- AC 6. WHEN the user picks a date THEN the charts are placed on that date at the start time. The start time is in the same clock the charts show.
- AC 7. WHEN the user presses random THEN a random weekday with candles is taken from the whole history of that pair on that broker, the date field shows it and the charts are placed on it at the start time.
- AC 8. WHEN the chosen date has no candles for that pair (weekend, holiday, before the start of the history) THEN nothing is loaded and the bar says so.

### Replay
- AC 9. WHEN a date is loaded THEN every chart shows candles only up to the current instant; nothing later is visible, also when scrolling or zooming.
- AC 10. WHEN the user presses forward THEN the instant moves one candle of the step timeframe ahead; WHEN the user presses back THEN it moves one candle back. Weekends and gaps without candles are skipped.
- AC 11. WHEN the instant moves THEN a chart in the step timeframe adds or removes one candle; a chart in a lower timeframe adds or removes the candles of that period; a chart in a higher timeframe keeps its candle in progress, which grows or shrinks to what had happened up to the instant.
- AC 12. WHEN the focus is not on a field THEN the right and left arrow keys do the same as forward and back.
- AC 13. WHEN the instant reaches the last closed candle of the history THEN forward is disabled; WHEN it reaches the first one THEN back is disabled.
- AC 14. WHEN the user changes the date, presses random, or changes broker or pair THEN the replay restarts at the new place. Changing the step timeframe keeps the instant; when the new step is larger and the instant falls inside one of its candles, the instant moves back to the start of that candle, so nothing later is ever shown.

### Charts
- AC 15. The section shows one chart or two side by side (split), as in Charts; each chart has its own timeframe and all share the instant.
- AC 16. WHEN the user changes the timeframe of a chart THEN the instant stays the same.
- AC 17. The charts draw the moving averages of the user's templates, calculated only with the candles up to the instant.
- AC 18. The charts of the section show no live data: no current price, positions, orders, alerts or drawings of the live chart, and no trading menu.
- AC 19. WHEN a chart has no candles of its timeframe at the instant (its history starts later) THEN that chart shows an empty state and the other one keeps working.

## Out of scope
- Mobile: the section exists only on desktop; the mobile menu has no Backtest entry.
- Fictitious positions, spread and the notebook (next spec of the epic).
- Saving and reopening sessions: leaving the section or reloading the page loses the instant.
- Drawings in the section.
- Automatic play (advancing on a timer).
- Hiding the date in random mode.
- Requiring a minimum number of earlier candles for a random date.
