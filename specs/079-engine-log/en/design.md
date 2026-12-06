# 079 — Engine log · Design

## db
`engine_events`: `id` (serial), `at` (timestamptz, default now), `broker` (text, null for a settings change), `symbol` (text, null), `cross_at` (timestamptz, null), `direction` (text, null), `action` (text), `detail` (text), index on `(at desc)` and `(broker, at desc)`. Hand-written migration `2026120712xxxx_engine_events`.

## backend
- `engine/engine-events.ts`:
  - `recordEngineEvent({ broker, symbol, crossAt, direction, action, detail })`: writes the `[ENGINE]` log line (same text as today), inserts the row (errors logged, never thrown into the engine) and calls the listener with the stored event.
  - `onEngineEvent(fn)`: one listener, set in `index.ts` to broadcast over WS.
  - `listEngineEvents({ broker?, before?, limit })`: newest first, `limit` 1–200 (default 50), `before` = an event id for older pages.
  - `pruneEngineEvents()`: deletes events older than 30 days; run on start and every hour.
- `engine.ts`: its `log()` calls `recordEngineEvent`, with the entry's direction where known. Actions: `open`, `place`, `fill`, `cancel`, `close`, `done`, `skip`, `reject`, `fail` (a close or cancel the EA refused).
- `routes/engine.ts`: `GET /engine/events?broker=&before=&limit=` (validated, 400); `PUT /engine/settings` records a `settings` event ("on, DEMO+FTMO, From 23:00, Target 2R, spread saving on").
- WS: `engine_event` with the event, to every client (like `entry_groups`).

## frontend
- `features/engine/useEngineEvents.ts`: loads the first page, prepends `engine_event` messages (filtered by the chosen account), `loadOlder()` with `before` = the last id.
- `features/engine/EngineLog.tsx`: a `Section` "Log" under the settings, with a broker `Select` (All + the accounts) in its actions; `Table` on desktop (time · account · pair · action · detail), cards on a phone (the table/card pattern); action shown as a `Badge` (green open/place/fill, red reject/fail, gold skip, muted cancel/close/done/settings); pair green for buy and red for sell; `Button` "Load older" when the last page was full; `EmptyState` "No engine actions yet"; `Loading` while the first page loads.

## Data flow
engine → `recordEngineEvent` → `engine_events` + WS `engine_event` → `useEngineEvents` → `EngineLog`.

## Risks
- A burst of skips (many pairs at once) is a burst of inserts and WS messages: a few per M5 close, small.
- Times are stored in UTC and shown in Madrid time.

## Mockup
https://claude.ai/artifact/RG6whoUVJ5XLDFhES3xWQu — approved 2026-12-06.
- Desktop · Desk › Engine with the Log section under the settings: account filter, table, Load older.
- Mobile · the log as cards.
- Desktop · no actions yet.

Colours: the pair green for buy and red for sell (as in the journal); the action badge green (open, place, fill), red (reject, fail), gold (skip), muted (cancel, close, done, settings).
