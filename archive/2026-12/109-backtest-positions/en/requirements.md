# 109 — Backtest positions and notebook

> Status: **closed**
> Epic: [manual-backtesting](../../../epics/manual-backtesting/concept.md), candidate spec 2
> Follows: [108-candle-replay](../../../archive/2026-12/108-candle-replay/en/requirements.md)

## Context
Spec 108 delivered the Backtest section: the operator places the charts on a past instant and moves candle by candle. This spec adds the practice itself: fictitious buys and sells with SL and TP that the replay resolves as it moves, and a notebook that keeps the count in R. Nothing here reaches a broker or the trading tables. It also brings the two drawing tools the operator needs to read the chart, lines and rectangles. Saving sessions comes in the next spec of the epic.

## Affected layers
- frontend
- backend (only the current spread of a pair; see AC 9)

## User stories
- As an operator, I want to open a fictitious buy or sell with SL and TP on the current candle, so that I practise entries on a past day.
- As an operator, I want the replay to close my positions when the SL or the TP is touched, so that the result does not depend on my memory.
- As an operator, I want to move the SL and the TP and to close by hand, so that I manage the trade as I would live.
- As an operator, I want a notebook with every trade and the total in R, so that I see how the session is going.
- As an operator, I want going back to undo what happened later, so that I can repeat a stretch.

## Acceptance criteria

### Opening
- AC 1. WHEN a date is loaded THEN the section offers Buy and Sell. A position is opened with a side, an SL (required) and a TP (optional); SL and TP can be typed or placed on the chart.
- AC 2. WHEN the SL is not on the losing side of the entry, or the TP is not on the winning side, THEN the position cannot be opened and the form says why.
- AC 3. WHEN a position is opened THEN its entry is the current price of the replay (the close of the last candle shown): a buy enters at that price plus the spread, a sell at that price.
- AC 4. Several positions can be open at once.
- AC 5. WHEN there is no M5 history for the current instant THEN Buy and Sell are disabled and the section says that positions need M5 candles on that date.

### On the chart
- AC 6. WHEN a position is open THEN every chart of the section shows its entry, SL and TP lines.
- AC 7. WHEN the operator drags the SL or the TP line, or edits them in the position's form, THEN the level changes from the current instant on; a level that would close the position at once is rejected.
- AC 8. WHEN the operator closes a position by hand THEN it closes at the current price: a buy at that price, a sell at that price plus the spread.

### Spread
- AC 9. The bar has a spread field in pips. WHEN the operator chooses a broker and a pair THEN the field is filled with the average spread of the last 10 minutes of that pair on that broker; the operator can change it, and the value applies to positions opened from then on.
- AC 10. WHEN there is no recent spread for the pair (broker disconnected, market closed) THEN the field keeps the last value used for that pair on that device, or stays empty; with an empty field the spread is 0.

### Resolution
- AC 11. WHEN the replay moves forward THEN every open position is checked against the M5 candles of the stretch just revealed, in order, whatever the step timeframe. A buy closes at its SL when the low reaches it and at its TP when the high reaches it; a sell is checked with the spread added to the high and the low.
- AC 12. WHEN a position closes by SL or TP THEN its exit price is the level, and the notebook gets the row.
- AC 13. WHEN the same M5 candle touches the SL and the TP of a position THEN the replay finishes the step and asks which came first before it can move again; the answer closes the position at that candle.
- AC 14. The result of a trade in R is its price gain divided by the distance from the entry to the SL the position was opened with; moving the SL later does not change that distance. The spread is included.

### Going back
- AC 15. WHEN the operator goes back THEN everything that happened after the new instant is undone: a position closed later is open again, a position opened later disappears with its row, and an SL or TP moved later returns to what it was. Moving forward again does not bring it back.

### Notebook
- AC 16. The section has a notebook panel that can be opened and closed. It lists the closed trades of the session, newest first: pair, opening date and time, side, entry, exit, how it closed (SL, TP or manual) and R, with the R in green or red.
- AC 17. The notebook shows the number of trades and the total in R; open positions are listed apart with their current R.
- AC 18. WHEN the operator presses Reset and confirms THEN the notebook is emptied and the open positions are discarded; the instant stays.
- AC 19. WHEN the operator loads another date, presses Random or changes broker or pair THEN the notebook keeps its closed trades. If there are open positions, the section asks first and, on confirmation, discards them. What happened before the change can no longer be undone by going back.

### Drawings and bar
- AC 20. Each chart of the section has the line and the rectangle tools of Charts, with the same way of drawing, moving, restyling and deleting them.
- AC 21. A drawing belongs to the session, to its pair and to the timeframe it was drawn on, as in Charts: it is shown again when that chart returns to that pair and timeframe, also on another date. It is not shown on the live chart, and the drawings of the live chart are not shown here.
- AC 22. WHEN the window is 1440 px wide or more THEN the whole bar fits on one line; on a narrower window it wraps.

### Pending orders
- AC 23. WHEN the operator right-clicks a chart of the section THEN a menu offers Buy and Sell at the current price (the same as the buttons of the bar) and Buy at and Sell at the price under the pointer. Without M5 history at the instant the four are left out.
- AC 24. Buy at and Sell at open the position form with that entry price: a pending order with an entry, an SL (required) and a TP (optional), each typed or dragged on the chart. The SL and the TP are checked against the entry, as in AC 2.
- AC 25. The kind of order follows from its price: a buy below the current price or a sell above it is a limit; a buy above or a sell below is a stop. The order keeps the spread the bar had when it was placed.
- AC 26. WHEN the replay moves forward THEN every pending order is checked against the M5 candles of the stretch, in order: a buy executes when the price plus the spread reaches its entry, a sell when the price reaches it. It executes at its entry and is an open position from that candle on.
- AC 27. WHEN the M5 candle that executes an order also touches its SL or its TP THEN the replay finishes the step and asks what happened: the level touched came after the entry, or the position is still open.
- AC 28. A pending order is shown on every chart and listed apart in the notebook. It can be edited (entry, SL, TP) and cancelled; a cancelled order leaves no row. The R of the position is measured against the SL the order had when it executed.
- AC 29. Going back undoes a placement, a change, a cancellation and an execution (AC 15). Reset, another date, Random and another broker or pair treat pending orders as open positions (AC 18 and 19).

### Changes agreed during implementation
These replace the wording of the criteria above where they differ.
- AC 30. The smallest chart shown is the base timeframe of the session. The steps below it are disabled (the steps go from M5 to W1) and a smaller step chosen before moves up to it. A date and Random need candles of the charts shown and of the step only.
- AC 31. Positions and orders are priced at the close of the base-timeframe candle that ends at the instant, and SL, TP and executions are checked on the candles of the base timeframe, in order. This replaces M5 in AC 5, 11, 13, 23, 26 and 27. Without a base candle ending at the instant, the menu leaves the entries out and the bar says why.
- AC 32. Positions and orders are opened from the right-click menu only; the bar has no Buy and Sell buttons (AC 1 and 23). The bar has the SL distance in pips and the TP at 1R, 2R or 3R that a new entry starts with; both can be changed in the form and on the chart.
- AC 33. Space moves forward and Backspace back, like the arrows, except while typing in a field.
- AC 34. Each chart also has the pip ruler of Charts; a measure is temporary and is not kept.
- AC 35. The notebook opens over the charts without moving them, has no horizontal scroll, and its width is dragged and remembered on the device.

## Out of scope
- Saving and reopening sessions: leaving the section or reloading the page loses the positions, the notebook and the drawings (next spec of the epic).
- The other drawing tools of Charts (Fibonacci, markers, marks, text).
- Expiry of pending orders, partial closes, lots, money and a fictitious balance.
- Marks of the closed trades on the chart.
- Statistics beyond the count and the total in R.
- Text or screenshots per trade.
- Mobile.
