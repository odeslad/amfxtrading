# Watchlist autotrader — concept

> Concept document, not a technical spec. Agreed with the user on 2026-12-06. Split into specs with `/amfx-spec-new`.

## Context
The watchlist (specs 073–076) computes, live and per pair, the signals of the strategy and the result of each one in R (Day R). Today the trader places those trades by hand. This epic automates them: an engine that places in a real account exactly what the list counts, so the account's day result and the list's Day R match except for spread and slippage. It is unrelated to the old `epics/trading-engine/` design (a generic strategy engine, never built).

## Vision
- **Same as the watchlist**: the engine trades every signal the list counts, with the same rules; nothing is invented on top.
- **One account to start**: DEMO, trading DEMO's own signals.
- **Risk**: 1R = 0.5% of the balance at entry; 1% later.
- **Spread saving (optional)**: enter at the signal price instead of paying the spread.
- **A status screen** shows what the engine is doing and why.

## How it works
1. A signal appears in the list for a pair of the account (after the From hour of the chosen config).
2. **Entry** at the signal price:
   - Buy: if ASK ≤ signal price → market; else a buy limit at the signal price.
   - Sell: if BID ≥ signal price → market; else a sell limit at the signal price.
   - With "spread saving" off, always at market.
   - A limit not filled is cancelled when the next signal of the pair comes or the price touches the stop first.
3. **Stop** = the signal's stop (1R). Lots from 0.5% of the balance over the stop distance (existing `risk_pct` sizing).
4. **Exit**, as the list values each signal:
   - the stop (-1R);
   - the Target, when the config has one (closed at T);
   - the next signal of the same pair: close the open trade and open the new one;
   - 23:00 Madrid (day change): close everything still open and cancel pending limits.
5. Every order goes through the existing command path (`POST /commands` → `command.json` → EA) with the engine's magic number.

## Details
| Topic | Decision |
|---|---|
| Config | One saved Stats config (broker, From, Target) chosen in the engine screen |
| Account | DEMO, its own signals |
| Sizing | 0.5% of balance per 1R (later 1%) |
| On/off | A switch in the screen. Off = no new entries; open trades keep their stop and are still closed by the exit rules |
| Manual change | A trade closed or modified by hand leaves the engine's control; the engine goes on with the next signal |
| Restart | The engine rebuilds its state from the open positions/orders with its magic number and the stored signals |
| Status screen | On/off · config in use · open trades and pending limits (signal, R, reason) · today's log (opened, closed, why, EA errors) · account R of the day vs list Day R |

## Scope by phases
- **v1**: DEMO, 0.5%, market + spread-saving limits, every exit rule, on/off, status screen.
- **Later**: 1% risk, more accounts (mirror preset), alerts on engine errors.

## Candidate specs
1. **Engine core [backend]** — follow the list's signals for the account; entry (market/limit), sizing, stop, exits (next signal, Target, 23:00), limit cancellation, magic number, state persisted and rebuilt on restart, on/off flag; DEMO only.
2. **Engine log and state API [backend + db]** — table of engine actions (opened, closed, cancelled, error, reason), `GET` state and log, on/off and config endpoints, WS message on each change.
3. **Engine status screen [frontend]** — the screen above (mockup first).
4. **Risk to 1% and more accounts** — later.

## Open questions
- Whether the EA needs any change (the current commands cover market, limit, close and modify; to be checked in spec 1's design).
- What to do if the EA rejects an order (retry or skip the signal).
