# Strategies

> Concept document, not a technical spec. Source of the specs listed under *Candidate specs*.

## Context
The watchlist (specs 073–076) and the engine (specs 077–087) follow one market reading: a day-trading strategy. Its settings are scattered and partly duplicated: the watchlist keeps broker, From, Target and the pairs filter on the device, while each engine account keeps its own From, Target, pairs off, pause and spread filter on the server. The user wants that whole section to be saved as a **strategy**, to be able to add more strategies, starting later with a swing-trading one whose entry, stop and moving averages are different.

## Vision
- **A strategy is a market reading**: its moving averages, entry and stop are fixed by its type (code) and shown as a legend in the watchlist and the engine.
- **One strategy per type**: today Day trading; Swing comes later as a new type with its own rules.
- **Variants** of a strategy are selections that never change entry or stop: pairs (per broker, as the engine has them today), From and Target.
- **Strategy settings** belong to the strategy and apply to all its variants: for Day trading, the pause (22:45–2:00) and the spread filter, editable as today.
- **The watchlist is the backtest of the engine**: it counts exactly what the engine would trade.
- **The watchlist and the engine share everything**: the engine trades a strategy + variant exactly as the watchlist counts it; it only adds execution: account, risk, spread saving, on/off.
- **Unify first**: phase 1 turns today's day-trading section into this model without changing its behaviour; Swing is designed afterwards.

## How it works
1. Desk shows a strategy selector on top; below it the strategy's tabs (Watchlist, Stats, Engine) and its legend.
2. Watchlist and Stats pick a variant of the strategy and show its signals and results — what the engine would do with it.
3. Each engine account picks the strategy + variant it trades, plus its execution settings.
4. Editing a variant (pairs, From, Target) changes what the watchlist counts and what every engine account on that variant trades.

## Model
| Level | Holds | Where |
|---|---|---|
| **Strategy** (Day trading) | MAs, entry and stop (code, legend) · pause and spread filter (editable) | Code + server |
| **Variant** | Name · pairs per broker · From · Target | Server, several per strategy |
| **Engine per account** | Strategy + variant · risk · spread saving · on/off | Server |

**Migration**: every engine account becomes a variant with its current From, Target and pairs, assigned to it; its pause and spread filter become the strategy's settings (the values of the account in use, DEMO). The watchlist's device filters (broker, From, Target, pairs) give way to the variant picker.

## Scope by phases
- **Phase 1 — strategies model**: Day trading as the only strategy, variants, strategy settings, engine on variants, Desk selector and legend. Same behaviour as today.
- **Phase 2 — Swing**: a new strategy type with its own MAs, entry and stop (explored in its own epic round).

## Candidate specs
1. **[db + backend] Strategies and variants** — strategy catalog in code (Day trading + legend), strategy settings, variants table, engine accounts on a variant; migration from today's engine settings; API.
2. **[backend] Watchlist and Stats per variant** — signals and results computed for a variant's pairs, From and Target; engine reads its variant and the strategy settings.
3. **[frontend] Desk by strategy** — strategy selector and legend; variant picker and editor in Watchlist/Stats; engine accounts choose a variant; device filters removed.
4. **Swing strategy** — to be explored (entry, stop, MAs, exits) before becoming specs.

## Open questions
- Swing rules: trend, entry, stop, exits, timeframes (W1 now available).
- Whether stored watchlist days must carry the strategy once Swing exists (today they are day-trading only).
- If two accounts trade the same variant, a variant edit moves both: acceptable, or confirm before saving?
