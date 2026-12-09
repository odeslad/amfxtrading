# Strategies

> Concept document, not a technical spec. Source of the specs listed under *Candidate specs*.

## Context
The watchlist (specs 073–076) and the engine (specs 077–087) follow one market reading: a day-trading strategy. Phase 1 (specs 092–094, closed) turned that section into a **strategy** with **variants**: the engine and the watchlist share the variant's pairs, From and Target, and the strategy's pause and spread filter. Reviewing it on production, the user wants the strategy's own settings apart from its variants, its moving averages configurable, and a daily trend that sets the take profit. Swing trading comes later as another strategy.

## Vision
- **A strategy is a market reading**: the code fixes its **rules** (how the averages are read, the entry, the stop, the day end); the strategy's **settings** choose the numbers (which averages, which TP).
- **Three levels, each in its own place**:
  - **Strategy settings** — its own panel, next to the strategy selector.
  - **Variant** — the variants panel (pencil): name, working hours and pairs only.
  - **Engine account** — on/off, variant, risk, spread saving.
- **TP and SL belong to the strategy**, not to the variant: the variant only chooses when and what to trade.
- **The watchlist is the backtest of the engine**: changing a strategy setting recomputes the watchlist and its Stats with the new values, as a backtest would.
- **Every signal is traded; its TP depends on how it stands against the D1 state**: with the trend or counter-trend, normal or strong — four TPs.

## Day trading: rules (code) and settings
| Timeframe | Rule (code) | Setting | Today |
|---|---|---|---|
| **D1** | Last closed day: close above both EMAs = **strong bullish**; above the fast only = **bullish**; below the fast (even above the slow) = **bearish**; below both = **strong bearish** | Fast / slow EMA | 50 / 200 (new) |
| **H1** | Trend and entry zone between the two EMAs | Fast / slow EMA | 24 / 48 |
| **M5** | Signal: the EMAs cross with the H1 trend after the price touches the zone again | Fast / slow EMA | 12 / 24 |
| **TP** | By the signal against the D1 state: **with, strong** (buy in strong bullish) · **with, normal** (buy in bullish) · **counter, normal** (buy in bearish) · **counter, strong** (buy in strong bearish); symmetric for sells | Four TPs (R, or Off) | new (replaces the variant's Target) |
| **SL** | The signal's stop (1R) | — | as today |
| **Session** | Pause; spread filter (engine only); day end 23:00 Madrid | Pause · spread filter | 22:45–01:00 · 2× / 10 min |

## Model
| Level | Holds | Where |
|---|---|---|
| **Strategy** (Day trading) | Rules (code, legend) · D1, H1, M5 EMAs · four TPs · pause · spread filter | Code + server |
| **Variant** | Name · From (working hours) · pairs | Server, several per strategy |
| **Engine per account** | Variant · risk · spread saving · on/off | Server |

## Scope by phases
- **Phase 1 — strategies model** (done: 092, 093, 094).
- **Phase 2 — Day trading settings**: strategy settings panel, configurable EMAs, D1 state, a TP per case (with / counter, normal / strong), watchlist recomputed on a settings change.
- **Phase 3 — Swing**: a new strategy type (its own epic round).

## Candidate specs
1. **[db + backend] Day trading settings and D1 state** — strategy settings gain the D1/H1/M5 EMAs and the four TPs; the variant drops Target; signals carry the D1 state; the watchlist and the engine take the TP of the signal's case.
2. **[backend] Watchlist recomputed on settings** — a settings change rebuilds the stored watchlist days with the new EMAs (as far back as the M5 history goes); Stats and Engine Stats follow.
3. **[frontend] Strategy settings panel** — its own panel next to the strategy selector (EMAs, four TPs, pause, spread); the variants panel keeps name, From and pairs; legend shows the D1 state and the EMAs in use; mockup first.
4. **Swing strategy** — to explore.

## Decisions
- Recompute depth: after a settings change the watchlist backtest goes as far back as the M5 candles allow (about 5 weeks at the 10 000-candle target); accepted.
- Each watchlist row shows its pair's D1 state (strong bullish, bullish, bearish, strong bearish).
- A settings change asks for confirmation before saving: it moves every engine account and the backtest at once.

## Open questions
- Swing rules: trend, entry, stop, exits, timeframes (W1 available).
