# 080 — Engine tunable rules · Design

## db
`engine_settings` gains: `risk_pct` (float, default 0.5), `pause_from` (int, minutes of the Madrid clock, default 1365 = 22:45), `pause_to` (int, default 120 = 02:00), `spread_ratio` (float, default 2; 0 = Off), `spread_window` (int, minutes, default 10). Hand-written migration; the existing row takes the defaults, so the engine behaves as today until something is changed.

## backend
- `engine-rules.ts`: `RISK_PCT`, `OPEN_FROM_MS`, `SPREAD_MAX_RATIO` become the defaults; `inOpeningHours(crossAt, pauseFrom, pauseTo)` and `spreadTooWide(spread, average, ratio)` take the setting (ratio 0 = never too wide). The minutes are turned into the candles' day clock (day starts 23:00 Madrid): opening allowed from `pauseTo` until `pauseFrom`. Lists of allowed values exported: `RISK_OPTIONS`, `PAUSE_FROM_OPTIONS` (20:00–22:45), `PAUSE_TO_OPTIONS` (00:00–06:00), `SPREAD_RATIO_OPTIONS` (0, 1.5, 2, 3), `SPREAD_WINDOW_OPTIONS` (5, 10, 15, 30).
- `engine.ts`: spread samples kept 30 min (the longest window); the average uses the setting's window; lots sized with `settings.riskPct`; the skip text uses the chosen hours.
- `routes/engine.ts`: `parseEngineSettings` validates the five new fields against the lists (400); `GET` returns them (`riskPct` no longer a constant); `settingsText` adds "Risk 0.5% · Pause 22:45–02:00 · Spread 2×/10m" (or "Spread off").

## frontend
- `EngineSettings.tsx`: "Risk per 1R" becomes a `Select`; new rows "No new trades" (two `Select`, from → until) and "Spread filter" (two `Select`, limit and window; window disabled with Off), all saved at once like the other settings. The "Session rules (fixed)" `Hint` keeps only the 22:45 close.
- `useEngineSettings.ts`: the type gains the five fields.

## Contract
No change to the EA. `GET/PUT /engine/settings` gains fields; the frontend ships after the backend.

## Risks
- A wrong pause could block every opening: the lists keep "from" before 22:45 and "until" before 06:00, so the window is always 06:00–20:00 at least.
- Raising the risk changes only new trades.

## Mockup
https://claude.ai/artifact/1fs6xansScsgYBYaopJTUe — approved 2026-12-06.
- Desktop · Desk › Engine settings with the three lists and the reduced fixed box.
- Mobile · the same settings stacked.
