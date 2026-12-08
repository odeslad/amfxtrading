# 091 — Weekly timeframe (W1) · Design

## Approach
W1 is added to every timeframe list that holds D1 today. `candles.timeframe` is a string: no migration. The EA ↔ backend contract grows (new tick fields, new file name) but stays backward compatible: old EAs simply send no W1.

## Data flow
State EA → tick `w1_time/open/high/low` → backend `candle-close` stores the closed W1 candle and emits `candle`; State EA → `candles_<SYM>_W1.json` → file watcher → `candles`; Settings › Data → `sync-command.json` with `W1` → Commands EA → `sync/<SYM>_W1.json` → backend; frontend chart builds the live W1 candle from the tick.

## Per layer
- **backend**
  - `bridge/file-watcher.ts`: `TIMEFRAME_RE` accepts `W1`.
  - `services/candle-close.ts`, `alerts/ema-alert-evaluator.ts`, `alerts/ema-notification-evaluator.ts`: a `W1` / `w1_*` entry.
  - `indicators/timeframe.ts`: `W1: 10080`.
  - `routes/candle-sync.ts` (`SYNC_TIMEFRAMES`, default target 1 000 for W1), `routes/ema-notifications.ts`, `routes/split-layouts.ts`: `W1` in the lists. `ma-templates.ts` already has it.
- **ea**
  - `HttpBridgeState.mq4` 3.18: tick gains `w1_*`; W1 history written at start and the recent bars every 60 s, like D1; `PeriodToLabel` gains W1.
  - `HttpBridgeCommands.mq4` 2.26: `LabelToPeriod("W1")`.
- **frontend**
  - Lists: `ChartToolbar`, `AlertsPanel`, `NewTradePanel`, `useCandleSync` (W1 row, default target 1 000), `useEmaNotifications`, `useSplitLayouts`, MA templates panel.
  - Chart: `ChartSlot` tick map `W1 → w1_*`; `LightweightChart` and `useEmaCrossTrades` `TF_SECONDS.W1 = 604800`; W1 shows year-start lines only (no daily / monthly rollovers); `NEXT_TIMEFRAME_UP`: D1 → W1, W1 → D1.

## Deploy order
Backend → EA (pipeline compiles; the user reloads the terminals through the watchdog) → frontend.

## Risks
- W1 candle time follows the existing convention (broker open time stored as UTC, 1 h shift in the front); with Sunday opens it must be checked on the chart.
- A broker may hold few weekly bars: the sync takes what MT4 gives.

## Mockup
https://claude.ai/artifact/Ea58N3REbYJyAbdgVYyzYN — approved. Artboards: 1 chart toolbar + weekly chart · 2 Settings › Data W1 row · 3 mobile toolbar.
