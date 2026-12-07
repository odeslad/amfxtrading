# 086 — Engine pairs per account · Design

## Approach
Store the pairs turned **off** per account, so every pair (also one activated later) starts on.

## DB
- `engine_account_settings."pairsOff" TEXT[] NOT NULL DEFAULT '{}'` — hand-written migration; existing rows get the empty list (all on).

## Backend
- `AccountSettingsValue.pairsOff: string[]`; `ACCOUNT_DEFAULTS.pairsOff = []`.
- `parseAccountSettings`: `pairsOff` required, an array of unique non-empty strings (at most 64); not checked against the broker's pairs, so a pair turned off and later deactivated in Visibility does no harm.
- `settingsText`: adds "Pairs off: A, B" or "All pairs".
- `onEngineSignals`: after the `fromHour` check, `if (settings.pairsOff.includes(symbol))` → skip "Pair off". The entry of the previous signal is still ended before (AC 4).
- `GET /engine/settings` returns `pairsOff` with each account.

## Frontend
- `AccountSettings.pairsOff: string[]`.
- `EnginePairs` (new, in `features/engine/`): the broker's active pairs from `useVisibility` / broker symbols, as `Chip` (selected = on), plus "N of M on" and `LinkButton` All / None; `onChange({ pairsOff })`.
- `EngineAccountSettings`: a **Pairs** row (stacked on mobile).
- `EngineAccountsTable`: a **Pairs** column "on / total".

## Mockup
https://claude.ai/artifact/GHG97wXdFVYzND4nh35vhe — desktop list + detail, mobile detail.

## Risks
- The db commit and the backend commit must deploy together (the backend reads the new column): push them in one backend push.
