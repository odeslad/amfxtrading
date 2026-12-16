# 109 — Backtest positions and notebook · Design

## Approach

Positions and the notebook live in the frontend, in memory, inside the Backtest section of spec 108. They are plain data moved by pure functions: open, modify, close, resolve a stretch of M5 candles, undo to an instant. Nothing is stored in the database and nothing reaches the trading routes. The only backend change is a small route that gives the average spread of a pair over the last 10 minutes.

### Position model

| Field | Meaning |
|---|---|
| `id` | Local number, also used as the "ticket" the chart needs |
| `broker`, `symbol`, `side` | Where and which way |
| `openInstant` | Replay instant at which it was opened |
| `entry` | Buy: price + spread. Sell: price |
| `initialSl` | SL at opening; the R is always measured against it |
| `sl`, `tp` | Current levels (`tp` may be empty) |
| `spread` | Spread in price units fixed at opening |

A closed trade adds `exit`, `exitInstant`, `reason` (`sl`, `tp`, `manual`) and `r`.

### Prices

- The current price is the close of the M5 candle that ends at the instant. It is a bid.
- Buy: enters at bid + spread, leaves at bid. Sell: enters at bid, leaves at bid + spread.
- R = gain in price ÷ distance from `entry` to `initialSl`.

### Resolution

When the instant moves forward from `A` to `B`, the M5 candles that closed in `(A, B]` are walked in order for each open position:

| Side | SL hit when | TP hit when |
|---|---|---|
| Buy | low ≤ SL | high ≥ TP |
| Sell | high + spread ≥ SL | low + spread ≤ TP |

- One hit: the position closes at the level, with the candle's close time as exit instant.
- Both in the same candle: the position waits for the operator. The step is completed for the charts and for the other positions, a dialog asks which came first, and forward and back are blocked until it is answered. The answer closes the position at that candle.

This changes the wording of AC 13: the replay does not stop mid-step on the M5 candle, it finishes the step and asks before going on. Stopping mid-step would leave the instant off the step grid, which spec 108 avoids.

### Pending orders

A pending order is a position that is not in the market yet: the same data, kept in its own list, with `entry` as the price it waits for. It is placed from the chart's right-click menu.

| Order | Executes when (M5 candle) |
|---|---|
| Buy limit (entry below the price) | low + spread ≤ entry |
| Buy stop (entry above) | high + spread ≥ entry |
| Sell limit (entry above the price) | high ≥ entry |
| Sell stop (entry below) | low ≤ entry |

- On each M5 candle of the stretch, orders are checked first and positions after; an order placed at instant `T` is checked from the first candle that closes after `T`.
- An executed order becomes an open position at its entry, with `initialSl` = the SL it has at that moment; its SL and TP are checked from the next candle on.
- If the executing candle also touches the SL or the TP, the position waits like a tie: the dialog offers each level touched and "Still open". This reuses the tie state with the list of answers allowed.
- Validation of the levels is the one of a new position measured from the entry instead of the current price. An entry equal to the current price is rejected: that is a market order.
- Placing, changing, cancelling and executing are logged, so going back undoes them.

The chart draws a pending order through the pending types it already knows (limit and stop, with the entry line in its own colour); with `positionLabel` the text is the section's. One more opt-in lets the entry line of a pending order be dragged, as its SL and TP: Charts moves pending orders from its panel, not by dragging, and does not set it.

### M5 history

- The section loads an M5 window around the instant with the same hook the charts use.
- Buy and Sell are enabled only when an M5 candle ends exactly at the instant (AC 5).
- With open positions, forward waits until the M5 window covers the next instant.

### Undo

Every change (open, modify, close) is logged with its instant and the state before it. Going back to instant `T` restores the state before the first logged change later than `T` and drops the rest of the log. Loading another date, Random, or changing broker or pair empties the log (AC 19).

### Chart

`LightweightChart` already draws positions with entry, SL and TP lines, drags SL and TP, and has a close button and an edit action on the label. The section gives it the open positions in the shape it expects. Two small opt-in additions:

- `positionLabel`: a function that writes the text of each line, so Backtest shows R (`BUY @ 1.08520  +0.40 R`) where Charts shows lots and money.
- A way to drop a dragged level the section rejects (AC 7), so the line returns to its place.

The new position form shows a draft on the chart as one more position; dragging its SL or TP line fills the form. That is how a level is "placed on the chart" (AC 1).

### Drawings

`LightweightChart` already has the drawing tools; the section turns on two of them, line and rectangle, with two buttons in each chart toolbar. The drawings are kept in memory per pair and timeframe and handed back to the chart when it is mounted again, so they survive a change of date or of timeframe. They never go through the `/drawings` route of Charts.

### Bar on one line

The bar is tightened: smaller gaps, no dividers, Random as an icon button, shorter labels, narrower move buttons and the instant in a smaller size. At 1440 px it fits on one line; below that it wraps.

### Spread

- Backend: `store/spreads.ts` keeps, per broker and pair, the sum and count of `ask − bid` in one-minute buckets for the last 10 minutes, fed where ticks are already stored. `GET /symbols/spread?broker=&symbol=` answers `{ spread }` in price units, or `null` when there was no tick in that time.
- Frontend: converts to pips, fills the field when the broker or pair changes, and remembers the last value per pair in `localStorage` (`backtest.spreads`).

### As built

Agreed with the user during implementation (AC 30–35); where this differs from the sections above, this is what the code does.

- **Base timeframe**: the smallest chart shown. Its candles replace M5 everywhere above: the price of the instant is the close of the base candle ending at it, and `resolve` walks base candles (it takes the candle length). The step is never below it: smaller options are disabled, a smaller stored step is raised, and W1 is a step. A change of chart timeframe that leaves the instant inside a base candle goes back to that candle's start and undoes what came later. A date and Random look only at the charts shown and the step.
- **Opening**: from the right-click menu only. The bar has no Buy and Sell; it has "SL · pips" and a 1R / 2R / 3R selector, kept in `backtest.setup`, that give a new entry its starting SL and TP.
- **Keys**: Space and Backspace step like the right and left arrows.
- **Ruler**: a third tool button in each chart toolbar; the measure is the temporary one of Charts.
- **Notebook**: a docked `SidePanel` inside an overlay over the charts, so they keep their width; the width is dragged (visible grip on the edge) and kept in `backtest.setup`; closed trades are grid rows instead of the shared `Table`, to avoid a horizontal scroll.
- **Chart**: more opt-in props in `LightweightChart`, none set by Charts: `followEnd`, `endGapRatio` (the last candle at a third from the right edge on load) and `onMovePendingEntry`. Each chart is given the most recent 1500 candles and asks for more when scrolled back.
- **Mockup**: artboards 1, 2, 5 and 7 still show the Buy and Sell buttons, the docked notebook and the M5 notice; they were not redrawn.

## Changes by layer

### backend

| File | Change |
|---|---|
| `src/store/spreads.ts` + test | Rolling 10-minute average spread per broker and pair |
| `src/index.ts` | Feed the store with each tick |
| `src/routes/symbols.ts` | `GET /symbols/spread` |
| `docs/architecture.md` | The new route |

No database change. The EA ↔ backend contract does not change.

### frontend

New in `features/backtest/`:

| File | Purpose |
|---|---|
| `backtestPositions.ts` + test | Pure functions: validate, open, modify, close, resolve, answer a tie, undo, R |
| `useBacktestPositions.ts` | State of the session: open positions, closed trades, log, pending tie |
| `BacktestNotebook.tsx` + css | Docked panel: count, total R, open positions, closed trades, Reset |
| `BacktestPositionForm.tsx` + css | Docked panel: new position and edit position |
| `BacktestTieDialog.tsx` + css | The question when a candle touches SL and TP |

Touched:

| File | Change |
|---|---|
| `BacktestPage.tsx` | M5 window, resolution on forward, undo on back, confirmations, panels |
| `BacktestBar.tsx` | Spread field, Buy, Sell, Notebook button, notice without M5; one-line layout |
| `BacktestChart.tsx` | Positions and draft on the chart, drag, close and edit actions; line and rectangle tools |
| `features/chart/LightweightChart.tsx` | `positionLabel` and the rejected-drag reset, both opt-in |

Reused from `shared/ui`: `SidePanel` (docked), `ConfirmDialog`, `NumberInput`, `Segmented`, `Button`, `Table`, `StatTile`, `Hint`. No new dependencies.

### docs

`.claude/CLAUDE.md` gets a short Backtest section (specs 108 and 109) in the backend architecture summary, where the other features are described.

## Mockup

https://claude.ai/artifact/MPqzPHp9Zc91D4JSd99SwQ

| Artboard | Shows |
|---|---|
| 1 · Open position + notebook | Position lines with R on both charts, a line and a rectangle drawn, the one-line bar with spread, Buy, Sell and the notebook button, the notebook panel |
| 2 · New position — form and draft lines | The form docked at the right and the draft lines to drag |
| 3 · Same candle touched SL and TP | The question |
| 4 · Reset confirmation | The confirmation |
| 5 · Date without M5 — positions disabled | Buy and Sell disabled and the notice |
| 6 · Right-click menu on the chart | Buy, Sell, Buy at and Sell at the price under the pointer |
| 7 · Pending order — form and lines | The form with the entry price and the order lines on the charts |

Desktop only, as the section.

## Risks

- **Shared chart component**: the two additions are opt-in and Charts does not set them; Charts must behave exactly as before.
- **Chart labels**: the chart computes money P&L for its labels from live prices; with `positionLabel` it must skip that path completely.
- **Gaps in M5**: a missing M5 candle is not checked; a level touched only inside a gap is missed. Accepted.
- **Exit at the level**: a candle that opens beyond the SL still exits at the SL. Accepted (AC 12).
- **Spread memory in the backend**: one small array per pair that sends ticks; reset when the backend restarts, so the field is empty for the first minutes after a deploy.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Keep positions in the database from the start | Saving is the next spec; doing it here mixes two concerns and doubles the size |
| Stop the replay on the M5 candle of a tie | Leaves the instant off the step grid and needs a special state in every chart |
| Compute the spread in the frontend from live ticks | The section would have to stay subscribed for 10 minutes before having a value |
