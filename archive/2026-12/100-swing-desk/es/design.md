# 100 — Swing en el desk · Diseño

## Enfoque
Swing reutiliza las piezas del desk: el selector de estrategia, la leyenda de reglas, el selector de variante, los paneles de ajustes y variantes, y las fichas y gráficos de Stats. Lo nuevo: dos tablas de trades en lugar de la lista de un día, un gráfico H1 pequeño para un trade y el envío en vivo de los trades abiertos. El servidor mantiene poca carga: la R en vivo sale del bid que ya tiene, y nada se recarga por tiempo.

## backend
- **Catálogo.** Swing pasa a `listed: true`. `GET /strategies` construye cada leyenda con los ajustes de esa estrategia (`periodsOf(settings)`), no con los periodos de day trading.
- **Abiertos en vivo.** `swing/swing.ts` guarda los trades abiertos en memoria, cargados de `swing_trades` al arrancar y tras cada reconstrucción de un par o recálculo. Cada segundo calcula la R y el MFE de cada trade abierto al último bid (`withLive`, spec 099). Envía un mensaje `swing_open` con los trades abiertos solo cuando algo cambió; la R se redondea a 0,01. Los abiertos son unas decenas de filas, así que no hay ninguna lectura de BD por tick.
- **Solo a quien mira.** El frame `subscribe` (spec 041) gana un campo opcional `swing: boolean`; un frame sin él equivale a false, porque cada frame sustituye al anterior. `swing_open` solo llega a los clientes con `swing: true`.
- **Cambios.** Tras reconstruir un par y cambiar sus trades cerrados, y al terminar un recálculo, el servidor envía `swing_trades_updated`, un mensaje pequeño a todos los clientes. La tabla de abiertos y las Stats se recargan una vez al recibirlo. Un mensaje `strategies` le dice al panel de ajustes cómo va el recálculo (`recompute` en la estrategia Swing, como la spec 097).
- **Gráfico del trade.** El gráfico lee `GET /candles` (H1, de 100 velas antes de la entrada a 50 después de la salida, unas 300 como mucho) solo al abrir el panel.

## frontend
- **`WatchlistPage`.** Se bifurca según la estrategia: day trading se pinta como hoy; Swing pinta `SwingWatchlist`. La página conserva la barra de pestañas, la barra de estrategia, el selector de variante y el filtro de broker. En Swing no hay selector de día, y los totales de las dos tablas van en la barra de pestañas.
- **`features/swing/`:**
  - `useSwingTrades`: carga `/swing/open` y `/swing/trades` (últimos 3 meses; 7 días hasta el 2026-12-13), se suscribe con `swing: true` mientras está montado, aplica `swing_open` y recarga con `swing_trades_updated`.
  - `SwingTables`: las tablas Abiertos y Cerrados (`Table` de `shared/ui`, tarjetas en móvil).
  - `SwingTradePanel`: el detalle del trade. Se abre al lado en escritorio y como hoja inferior en móvil, como New Trade.
  - `SwingTradeChart`: un gráfico pequeño de solo lectura con `lightweight-charts`, con las velas H1, las dos EMAs H1 (`calculateMa`), líneas de precio de entrada, stop y TP, y marcas de entrada y salida.
- **Stats.** `WatchlistStats` con Swing lee `/swing/trades` en el rango y reutiliza `StatsSummary`, `DayRChart` y `PairRChart`. Los trades cuentan en su día de salida. La ficha extra **Exits** muestra qué parte cerró por stop, EMA y TP.
- **Panel de ajustes.** Con Swing muestra las EMAs D1 y H1, los TPs fuerte y normal y el filtro de spread. Oculta la pausa, las EMAs M5 y los TPs a la contra, y muestra el avance del recálculo.
- **Panel de variantes.** Con Swing oculta From.
- Todos los controles salen de `shared/ui`. Nada cambia en day trading.

## Flujo de datos
Ticks → `swing.ts` (bid) → `swing_open` (WS, solo suscritos) → tabla de abiertos.
Cierre H1 → `rebuildPair` → `swing_trades_updated` → recarga de `/swing/open` + `/swing/trades`.
Ajustes → recálculo → `strategies` (avance) → `swing_trades_updated` al final.

## Archivos
- backend: `strategies/catalog.ts`, `routes/strategies.ts`, `swing/swing.ts` (+ test), `swing/swing-store.ts`, `ws/policy.ts` (+ test), `ws/ws.ts`, `index.ts`.
- frontend: `features/watchlist/WatchlistPage.tsx`, `features/watchlist/stats/WatchlistStats.tsx`, `features/swing/*` (nuevo), `features/strategies/StrategySettingsPanel.tsx`, `features/strategies/VariantsPanel.tsx`, `features/strategies/StrategyBar.tsx`, `lib/useStrategies.ts`, el cliente WS (frame de suscripción).

## Contrato
El contrato EA ↔ backend no cambia. El frame WS `subscribe` gana un campo opcional, así que los clientes antiguos siguen funcionando.

## Riesgos
- **El frame de suscripción sustituye a la vez los pares de ticks y la marca de swing.** La página del gráfico y la watchlist envían frames. El cliente debe juntar sus pares de ticks y la marca de swing en un solo frame, o el frame de una página borraría lo de la otra.
- **El gráfico lee velas en hora del broker** (memoria: convención de hora de velas). Usa el mismo desplazamiento de 1 h que la página del gráfico.

## Maqueta
Aprobada el 2026-12-10: https://claude.ai/artifact/61Kuuk1tNXsQgQUKZMe89y
- Escritorio · Watchlist Swing + detalle H1
- Escritorio · Stats Swing
- Escritorio · Ajustes y variantes de Swing
- Móvil · Watchlist Swing
- Móvil · Detalle del trade
