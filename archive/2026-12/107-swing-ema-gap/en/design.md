# 107 — Swing EMA gap filter · Design

## Approach
Two new strategy settings in pips, `emaGapMin` and `emaGapMax` (null = no limit), stored with the other strategy settings and read only by Swing. At each entry cross the swing rules measure the EMA gap of the stretch since the previous cross and skip the signal when it falls outside the limits. A change follows the path of the other swing settings: save, recompute every pair, announce progress, reload.

## Per layer

### db
- `strategy_settings."emaGapMin"` and `"emaGapMax"`, `DOUBLE PRECISION`, nullable. Hand-written migration `20261214090000_swing_ema_gap`; existing rows take null, so nothing changes on deploy.

### backend
- `strategies/account-settings.ts` · `strategies/store.ts`: `StrategySettingsValue` gains `emaGapMin` and `emaGapMax` (`number | null`), default null.
- `routes/strategies.ts`: `PUT` settings reads both when sent (null, or a number above 0 and up to 500 with at most one decimal, else 400; a missing key keeps the stored one, null removes the limit) and rejects a Max below Min after merging with the stored values. Both join `SWING_REPLAY_KEYS`.
- `swing/swing-rules.ts`: `SwingSettings` gains `gapMin` and `gapMax` (`number | null`); `replaySwing` takes the pair's pip size. `emaGap(fast, slow, from, i, direction)` returns the largest distance on the side against the trade over the candles `from … i − 1`, in price; the entry check divides it by the pip and skips the signal outside the limits, before the stop is computed. A skipped signal opens nothing and the next cross is evaluated as usual.
- `swing/swing-store.ts`: `getSwingSettings` reads both; `computePair` passes the pip size from the existing `getPipSize` (`indicators/pip-size.ts`: 0.01 on JPY pairs, 0.0001 on the rest). `swingKey` appends `·gap <min>-<max>` only when one of them has a value, so today's rows still match and the deploy starts no recompute.
- `strategies/catalog.ts`: a legend line after the signal: "EMA gap: 1 to 20 pips between the H1 EMAs before the cross", "at least 1 pip", "at most 20 pips", or no line with both empty.
- Tests: `swing-rules.test.ts` (the gap measured on the side against the trade, a signal under Min skipped and the next cross still taken, a signal over Max skipped, both null leave the trades unchanged), `routes/strategies.test.ts` (parsing with null and with 0 rejected, Max below Min rejected, recompute on change, legend lines), `swing-store.test.ts` (the key with and without limits).

### frontend
- `lib/useStrategies.ts`: `StrategySettings.emaGapMin` and `emaGapMax` (`number | null`).
- `features/strategies/EmaGapSection.tsx` (new, Swing only): a section **EMA gap** after the EMAs with two `Row`s, Min and Max, each a `NumberInput` with the unit "pips", committed on blur like the EMA periods; an empty field (placeholder "none") is no limit and emptying one removes it; a `Hint` explains the measure, and an error hint replaces it when Max is below Min or a value is out of range. A valid change goes through the panel's confirm dialog with the swing recompute text.
- `StrategySettingsPanel.tsx` renders it with Swing; day trading does not.
- The legend comes from the backend: no frontend change.

## Data flow
Settings panel → `PUT /strategies/swing/settings` → saved → swing recompute (`strategies` WS message with progress) → `swing_trades_updated` → the watchlist and Stats reload. No change in the EA or its contract.

## Mockup
https://claude.ai/artifact/8LC3j9D4V8fE7kXBxF6mkH — approved 2026-12-13.
- Desktop · EMA gap empty (default)
- Desktop · Min 1, Max 20
- Desktop · Max below Min
- Desktop · confirm
- Mobile · settings
- Mobile · confirm

## Alternatives
- **Fixed options in a `Select`** (None, 1, 2, 3, 5 …) instead of free numbers: no validation and no typing, but the right value is not known yet and the operator will want to try intermediate ones. Free numbers, with the validation above.
- **Filtering after the replay** (dropping stored trades by their gap): cheaper, but wrong, because a skipped signal frees the pair for its next cross and the trades that follow change.

## Risks
- Thresholds chosen on the same history they are judged on flatter the result: the hint and the Stats are the operator's only guard. Expected and accepted.
- The same pip value means different things across pairs (out of scope: ATR).
- A recompute takes about a minute and the tables show the previous filter until it ends, as with the other settings.
