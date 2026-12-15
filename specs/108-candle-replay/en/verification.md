# 108 — Candle replay · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | build + lint + vitest | `npm run build`, `npm run lint`, `npx vitest run` | ✅ | Build OK, lint clean, 72 tests passed (19 new in `replayCandles.test.ts`: next and previous instant, weekend gap, candle in progress, several candles per step, W1 period, date to instant, day without candles, random date). The candle types, `parseCandles`, `TF_SECONDS`, the display shift and the weekend rule moved to `features/chart/candles.ts`; `ChartSlot` and `LightweightChart` import them with no change in behaviour. The candle in progress takes its start from the stored candle of the chart timeframe, so no grid is calculated for any timeframe. | 2.5 | 1 |
