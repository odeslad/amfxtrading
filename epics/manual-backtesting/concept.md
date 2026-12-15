# Manual backtesting — concept

## Context

The operator wants to practise on past market days: load a day, watch the chart as it was at that moment, move forward candle by candle and take fictitious trades whose results are counted.

Today the only way to do this is to scroll the live chart back, which shows the future, and to write the results by hand.

This is a concept document, not a technical spec. It records the product decisions agreed during the exploration and the specs the epic would be split into.

## Vision

- A new section in the menu, similar to Charts, with a backtesting bar below the charts.
- One broker and one pair per session, both chosen by the operator.
- One or two charts (split), as in Charts. All charts show the same instant, each in its own timeframe.
- The operator loads a specific date or a random one, and the charts move to that date at a start time.
- Forward and back arrows move the session by one candle of the step timeframe.
- Fictitious positions are simple: market entry on the current candle with SL and TP, measured in R.
- A notebook lists the trades of the session with a total. It has no relation to the scheme book (`/book`).
- A session can be reset, or saved and reopened later to continue where it stopped.

## How it works

1. The operator opens the section and chooses broker and pair.
2. In the bottom bar the operator sets the start time and the step timeframe. The bar remembers the last values used.
3. The operator loads a date, either a specific one or a random one. The date stays visible in both cases.
4. The charts show candles only up to that instant. Nothing later is visible.
5. Each press of the forward arrow adds one candle of the step timeframe. Charts in a higher timeframe do not add a candle: their candle in progress grows, as it would live.
6. The operator opens a buy or a sell with SL and TP on the current candle.
7. As the session moves forward, the system checks whether the SL or the TP was touched and writes the result in the notebook.
8. The operator can move SL and TP, or close the position by hand, at any moment.
9. The back arrow moves the session back and undoes what happened after that instant.
10. The operator resets the notebook or saves the session.

## Details

### Bottom bar

| Control | Behaviour |
|---|---|
| Date | A specific date chosen by the operator |
| Random | A random date from the whole history of the pair on that broker, weekends excluded |
| Start time | The time of day at which the charts are placed when a date is loaded |
| Step timeframe | The size of each forward or back step |
| Forward / back | Move one step; also available with the keyboard arrows |
| Spread | The spread applied to the fictitious positions |

### Synchronised charts

- All charts of the session share one instant.
- Each chart keeps its own timeframe and the operator's moving average templates.
- Example: stepping in M5 with one chart in M5 and one in H1, the M5 chart adds a candle and the H1 candle in progress grows by those five minutes.

### Fictitious positions

| Topic | Decision |
|---|---|
| Entry | Market only, on the current candle |
| Levels | SL and TP, both movable while the position is open |
| Close | By SL, by TP or by hand |
| Result | In R |
| SL/TP check | Always with the M5 candles, also when the step timeframe is higher. Whatever is touched first wins. |
| Same M5 candle touches SL and TP | The system asks the operator what happened |
| Spread | Applied to buys on entry and to sells on exit. The R includes it. |

### Spread

- When a session starts, the field is filled with the average spread of the last 10 minutes of that pair on that broker.
- The operator can change it.
- If the broker is disconnected or the market is closed there is no value: the field stays empty and the operator types one, or the last value used is kept.

### Going back

Going back undoes. Everything that happened after the new instant disappears:

- A position closed after that instant is open again.
- A position opened after that instant is removed.
- A change of SL or TP made after that instant is reverted.

### Notebook

- A list of the trades of the session: date and time, direction, entry, exit and result in R.
- A total in R.
- **Reset** empties the notebook.
- **Save** keeps the session: broker, pair, instant, open positions, notebook and drawings.
- A saved session can be reopened and continued where it stopped.

### Drawings

- The same drawing tools as in Charts.
- Drawings made in a backtesting session belong to that session. They do not appear on the live chart, and the drawings of the live chart do not appear in the session.
- They are saved with the session.

## Scope by phases

### First version

- Candle replay with synchronised charts.
- Fictitious positions and the notebook.
- Saved sessions.
- Drawings inside the session.

### Later

- Pending orders (limit and stop).
- Partial closes.
- Lots, money and a fictitious balance.
- Statistics across sessions.
- Several pairs in the same session.

## Candidate specs

Every spec includes a mockup approved by the operator before implementation.

| # | Spec | What it delivers |
|---|---|---|
| 1 | Candle replay | The new section: broker, pair, specific or random date, start time, step timeframe, forward and back, one or two synchronised charts with moving averages. No positions yet. |
| 2 | Fictitious positions and notebook | Buy and sell with SL and TP, spread, manual close, moving levels, M5 check, the question on a tie, undo when going back, notebook with R and total, reset. |
| 3 | Saved sessions | Save, list, reopen and continue, delete. |
| 4 | Drawings in backtesting | Draw during a session and save the drawings with it. |

Spec 1 is useful on its own to review past days. Spec 4 can go before spec 3 if drawings are missed early.

## Open questions

- The exact keyboard shortcuts.
- What happens when the M5 history of the pair does not reach as far back as the higher timeframes on the chosen date.
- Whether a random date must guarantee a minimum number of earlier candles for context.
