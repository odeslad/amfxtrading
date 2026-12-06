# 077 — Watchlist engine: core · Design

## Approach
A backend module `src/engine/` listens to the watchlist: after each M5 rebuild of a pair it receives the pair's signals, and on each tick the prices. For every chosen account it keeps at most one engine entry per pair (a market trade or a pending limit) and drives it with the existing command path. The stop and the Target go on the order itself (SL, TP), so the broker closes those; the engine itself closes on the next signal and at 23:00, and cancels limits.

No EA change: `HttpBridgeCommands` already takes `magic` on `buy/sell/buylimit/selllimit`, `close` deletes a pending order, and `HttpBridgeState` reports `magic`, `type` and `sl` of every order.

## db
Migration `NNN_engine` (hand-written SQL):
- `engine_settings` — one row: `on` (bool, default false), `brokers` (text[], default `{demo}`), `from_hour` (int, 23), `target` (float, 0 = Off), `spread_saving` (bool, true), `updated_at`.
- `engine_entries` — `id`, `broker`, `symbol`, `cross_at` (the signal), `direction`, `price`, `stop`, `ticket` (null until the EA answers), `kind` (`market` | `limit`), `state` (`pending` | `open` | `done`), `reason` (why it ended), `created_at`, `updated_at`. Unique `(broker, symbol, cross_at)` so a signal is traded once.

## backend
- `bridge/send-command.ts` (refactor out of `routes/commands.ts`): `sendCommand(broker, command)` → writes `command.json` through the same per-broker queue and resolves with the EA's result (`ok` + ticket, `error`, `cancelled`, `timeout`). The route keeps its 202 + WS behaviour on top; the engine awaits the promise. Same queue → the engine and the trader never write `command.json` at the same time.
- `watchlist.ts`: a small hook `onPairSignals(fn)` called after each rebuild with `{ broker, symbol, dayStart, signals }` (no other change to the list).
- `engine/engine-rules.ts` (pure, unit-tested):
  - `entryOrder(signal, ask, bid, spreadSaving)` → `market` or `limit` at the signal price.
  - `targetPrice(signal, target)` → TP or none.
  - `limitStillValid(entry, bid, ask)` → false once the price touches the stop.
  - `isManualChange(entry, position)` → the position's SL differs from the engine's.
- `engine/engine.ts`:
  - **New signal** (last signal of the pair is new, `crossedFrom` the From hour, engine on, broker chosen): close / cancel the pair's current entry, size with `calculateLots` (0.5% of the balance, entry = signal price, SL = signal stop), send the order with `ENGINE_MAGIC`, SL and TP; store the entry.
  - **Tick**: a pending limit whose stop is touched is cancelled.
  - **Positions** (each second): a pending limit seen as a market position → `open`; an entry no longer listed → `done` (stop, TP or by hand); an SL changed by hand → `done` (`manual`), left alone.
  - **Session end** (22:45 Madrid on the live M5 candle): close every open entry and cancel every pending limit. **Opening hours**: signals crossing from 22:45 to 02:00 are not traded. **Spread filter**: a signal is skipped when the spread is over twice the pair's 10-minute average (one sample per second per pair, kept in memory).
  - **Day change** (the tick's `d1_time` moves): close every open entry and cancel every pending limit of the chosen brokers.
  - **Off**: no new entries; open ones keep their SL/TP and are still closed at the next signal and at 23:00.
  - **Restart**: entries not `done` are reloaded from `engine_entries` and checked against the live positions by ticket and magic.
  - **EA rejects / timeout**: the entry is marked `done` with the reason; no retry.
  - One `[ENGINE]` log line per action (broker, pair, signal time, action, reason).
- Routes `GET` / `PUT /engine/settings` (validated: known brokers, hour 0–23, target in the list's TARGETS).

## frontend
- New main-menu section **Engine** (`/engine`), lazy-loaded like the others, with one tab **Settings** (the Status tab comes in the next spec).
- `features/engine/EngineSettings.tsx` from `shared/ui`: `Toggle` (on/off with `StatusDot`), `Chip` per broker (multiple choice), `Select` From and Target (same options as the watchlist), risk shown as text (0.5%), a label with the fixed rules (no openings 22:45–02:00, everything closed at 22:45, spread over twice its 10-min average skipped), `Toggle` spread saving. Every change is saved at once (`PUT`).

- **Gear icon**: trades already come with `magic` from `/trades` and positions/orders carry it in the WS `positions` message. A shared `isEngineMagic(magic)` (the same `ENGINE_MAGIC` as the backend, exposed by `GET /engine/settings`) drives a small blue gear icon (inline SVG) next to the pair in the journal, Positions and Orders, and a `Segmented` Source filter (All / Manual / Engine) on those tables.

## Data flow
tick → watchlist rebuild → `onPairSignals` → engine → `sendCommand` → `command.json` → EA → `result.json` → engine → `engine_entries`; positions (pipe) → engine (fills, stops, manual changes).

## Risks
- **Real orders**: the engine is off by default and only DEMO is chosen by default. The production validation runs on DEMO.
- The list's value of a replaced signal is the next signal's entry price; the engine closes at market at that moment, so slippage and spread make the account differ a little from the list.
- A local backend must not trade: the engine starts only when `FEATURE_PIPE` is on (no ticks → no signals) and the existing flags keep a local run off.

## Mockup
https://claude.ai/artifact/CuDVGv6VFzPia65pArEw1L — approved 2026-12-06.
- Desktop · Engine › Settings: on/off switch, accounts (multiple chips), From, Target, risk 0.5%, spread saving.
- Mobile · the same, stacked.
- Desktop · journal with the blue gear icon and the Source filter.
