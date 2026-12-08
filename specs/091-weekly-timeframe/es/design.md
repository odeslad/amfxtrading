# 091 — Temporalidad semanal (W1) · Diseño

## Enfoque
W1 se añade a todas las listas de temporalidades que hoy tienen D1. `candles.timeframe` es texto: sin migración. El contrato EA ↔ backend crece (campos nuevos en el tick, nombre de archivo nuevo) pero sigue siendo compatible: un EA antiguo simplemente no envía W1.

## Flujo de datos
EA de estado → tick `w1_time/open/high/low` → `candle-close` del backend guarda la vela W1 cerrada y emite `candle`; EA de estado → `candles_<SYM>_W1.json` → watcher → `candles`; Settings › Data → `sync-command.json` con `W1` → EA de órdenes → `sync/<SYM>_W1.json` → backend; el gráfico construye la vela W1 en curso desde el tick.

## Por capa
- **backend**
  - `bridge/file-watcher.ts`: `TIMEFRAME_RE` acepta `W1`.
  - `services/candle-close.ts`, `alerts/ema-alert-evaluator.ts`, `alerts/ema-notification-evaluator.ts`: una entrada `W1` / `w1_*`.
  - `indicators/timeframe.ts`: `W1: 10080`.
  - `routes/candle-sync.ts` (`SYNC_TIMEFRAMES`, objetivo por defecto 1 000 para W1), `routes/ema-notifications.ts`, `routes/split-layouts.ts`: `W1` en las listas. `ma-templates.ts` ya lo tiene.
- **ea**
  - `HttpBridgeState.mq4` 3.18: el tick añade `w1_*`; histórico W1 al arrancar y las últimas velas cada 60 s, como D1; `PeriodToLabel` añade W1.
  - `HttpBridgeCommands.mq4` 2.26: `LabelToPeriod("W1")`.
- **frontend**
  - Listas: `ChartToolbar`, `AlertsPanel`, `NewTradePanel`, `useCandleSync` (fila W1, objetivo por defecto 1 000), `useEmaNotifications`, `useSplitLayouts`, panel de plantillas.
  - Gráfico: `ChartSlot` mapa del tick `W1 → w1_*`; `LightweightChart` y `useEmaCrossTrades` `TF_SECONDS.W1 = 604800`; W1 solo muestra líneas de inicio de año (sin cambios de día ni de mes); `NEXT_TIMEFRAME_UP`: D1 → W1, W1 → D1.

## Orden de despliegue
Backend → EA (el pipeline compila; el usuario recarga los terminales con el watchdog) → frontend.

## Riesgos
- La hora de la vela W1 sigue la convención actual (apertura en hora del broker guardada como UTC, desplazamiento de 1 h en el front); con apertura en domingo hay que comprobarlo en el gráfico.
- Un broker puede tener pocas velas semanales: la sincronización toma lo que dé MT4.

## Maqueta
https://claude.ai/artifact/Ea58N3REbYJyAbdgVYyzYN — aprobada. Vistas: 1 barra del gráfico + gráfico semanal · 2 fila W1 en Settings › Data · 3 barra en móvil.
