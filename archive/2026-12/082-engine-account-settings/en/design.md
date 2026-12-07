# 082 — Engine settings per account · Design

## db
- New table `engine_account_settings`: `broker` (text, PK), `on` (bool, default false), `fromHour` (int, 23), `target` (float, 0), `spreadSaving` (bool, true), `riskPct` (float, 0.5), `pauseFrom` (int, 1365), `pauseTo` (int, 120), `spreadRatio` (float, 2), `spreadWindow` (int, 10), `updatedAt`. Columns in camelCase like `engine_settings`.
- Hand-written migration: create the table; insert one row per broker in `engine_settings.brokers` with today's values and `on = true`; then drop from `engine_settings` every column but `id`, `on` (the master switch) and `updatedAt`.

## backend
- `engine.ts`: `getEngineSettings()` → `{ on }` (master); `getAccountSettings(broker)` → the row or the defaults (off). A signal is traded when the master is on and the account is on; every rule reads the account's values.
- `routes/engine.ts`:
  - `GET /engine/settings` → `{ on, magic, accounts: [{ broker, on, fromHour, target, spreadSaving, riskPct, pauseFrom, pauseTo, spreadRatio, spreadWindow }] }`, one per broker of `brokers.json` (defaults for those without a row), sorted by name.
  - `PUT /engine/settings` `{ on }`: the master switch; log line `settings` "Engine on/off".
  - `PUT /engine/settings/:broker`: the account's settings, validated as in spec 080 (400; 404 for an unknown broker); upsert; log line `settings` with `broker` set and "On · From 23:00 · Target 2R · Risk 0.5% · …".
- Contract: the settings API changes shape. The frontend ships right after the backend; between both deploys the old screen cannot save.

## frontend
- `useEngineSettings`: loads the new shape; `setMaster(on)`, `changeAccount(broker, change)`; optimistic, back to the saved value with a toast on error (as today).
- `EngineSettings.tsx`: master `Section` (Engine on/off + StatusDot); then the accounts as a list and the chosen one's settings:
  - `EngineAccountsTable`: a `Table` with one row per account (account, state dot On/Off, From, Target, Risk, No new trades, Spread, Saving); a click picks the account (selected row tinted). On a phone, rows as cards with the summary in one line.
  - `EngineAccountSettings`: a `Section` titled with the chosen account, its `Toggle` in the actions, and the rows of today (From, Target, Risk, No new trades, Spread filter, Spread saving). Desktop: beside the list (420 px); phone: under the list.
  - The first account is chosen on load; the choice is kept in the URL (`?account=`).
  - Fixed-rule `Hint`, info `Hint` and the log below, as today.
- The Accounts chips go away (each card has its switch).

## Risks
- The migration drops columns: the copy runs first in the same migration.
- Many accounts: one short row each in the list; only the chosen one shows its settings.

## Mockup
https://claude.ai/artifact/K1m1aUg2r9GAaM2f85C8mJ — approved 2026-12-06.
- Desktop · master switch, accounts list with a summary per account, DEMO chosen and its settings beside the list, fixed rule below.
- Mobile · the list as rows with a one-line summary, the chosen account's settings under it.
