# 097 — EMAs configurables y recálculo de la watchlist · Diseño

## Enfoque

### db
`strategy_settings` gana seis columnas enteras con los valores de hoy por defecto: `d1Fast` 50, `d1Slow` 200, `h1Fast` 24, `h1Slow` 48, `m5Fast` 12, `m5Slow` 24. `watchlist_days` gana `periods` (texto, p. ej. `50/200·24/48·12/24`), los periodos con los que se calculó cada día guardado. Los días guardados antes de la spec 096 también hay que recalcularlos, así que la migración pone una clave provisional `pre-096`, distinta de la actual, y el primer arranque lo recalcula todo.

### backend
- **Periodos en un solo sitio.** `watchlist/periods.ts` guarda en memoria los `EmaPeriods` actuales: `{ d1: [f, s], h1: [f, s], m5: [f, s] }`. Los carga de `strategy_settings` al arrancar (por defecto si no hay fila) y `periodsKey()` les da nombre. Las constantes `H1_FAST`… `D1_SLOW` pasan a ser `DEFAULT_PERIODS`.
- **Las reglas puras reciben los periodos.** `replayDay(m5, h1, dayStart, dayEnd, periods)`, `d1StateOf(d1, dayStart, periods.d1)`, `rowOf`/`detailOf`/`liveEntry` (pasos de EMA en vivo) y `backfill-cases` los leen del argumento; nada lee una constante.
- **El calentamiento sigue al periodo lento.** M5 y H1 cargan `max(300, 3 × lento)` velas antes del día; D1 carga `max(600, 3 × lento)` días. Un par sin velas D1 suficientes conserva `d1State: null` (caso `with_normal`, como hoy).
- **Ajustes.** `PUT /strategies/:id/settings` acepta los seis periodos (opcionales, mezclados como los TPs). Cada uno es un entero de 2 a 500, con rápido < lento en cada par; si no, 400 con el motivo. Si cambió algún periodo:
  1. el store actualiza los periodos en memoria;
  2. la watchlist en vivo descarta el estado de los pares y reconstruye cada par al momento (el motor lo sigue por `PairSignals`);
  3. empieza el recálculo.
- **Recálculo.** `watchlist-store.recompute()`:
  - Calcula en memoria, con los periodos nuevos, todos los días guardados más los días cerrados que falten. Son unos 25 días × todos los pares, unos pocos miles de señales.
  - Después sustituye `watchlist_days` y `watchlist_day_signals` en una sola transacción. Si algo falla, no se escribe nada (CA 5).
  - El relleno periódico no corre mientras trabaja.
  - Un cambio nuevo durante el recálculo cancela el anterior y empieza de nuevo.
  - Al arrancar, cualquier día guardado cuyo `periods` no coincida con la clave actual lanza el mismo recálculo, así que un reinicio a medias termina el trabajo.
- **Estado.** `GET /strategies` añade `recompute: { running, done, total } | null` a la estrategia de day trading; el frontend consulta cada 3 s mientras dura. No hace falta un mensaje WS para unos minutos.
- **Leyenda.** `catalog.ts` construye las líneas de H1/M5 con los periodos en uso.

### frontend
- **Panel de ajustes.** `StrategySettingsPanel` añade una sección **EMAs** encima de Take profit. Tiene tres filas (D1 · H1 · M5), cada una con dos `NumberInput` (rápida, lenta). Al salir del campo, un valor cambiado pide la misma confirmación que el resto de ajustes: "Cambiar las EMAs recalcula la watchlist y sus Stats".
  - Si el backend rechaza un par, su error sale bajo la sección.
  - Mientras hay un recálculo, la sección muestra `ProgressBar` + "Recomputing the watchlist · n / total days".
- **Etiquetas de la watchlist.** Las de columnas y tarjetas (`H1 EMA 24`, `H1 EMA 48`, `M5 12 / 24`), el texto vacío y el `D1 EMA 50 / 200` de la leyenda leen los periodos de `strategy.settings`.
- **Stats.** Se recargan al terminar el recálculo.

### Flujo de datos
PUT de ajustes → store de periodos → (reconstrucción en vivo → filas WS `watchlist` + motor) y (recálculo → `watchlist_days` → Stats). El contrato EA ↔ backend no cambia.

## Archivos
- db: `backend/prisma/schema.prisma`, migración nueva.
- backend: `watchlist/periods.ts` (nuevo), `watchlist-rules.ts`, `watchlist.ts`, `d1-state.ts`, `backfill-cases.ts`, `watchlist-store.ts`, `strategies/store.ts`, `strategies/catalog.ts`, `routes/strategies.ts` (+ tests).
- frontend: `lib/useStrategies.ts`, `features/strategies/StrategySettingsPanel.tsx`, `StrategyBar.tsx`, `features/watchlist/WatchlistTable.tsx`, hook de recarga de Stats.

## Riesgos
- Un recálculo reproduce todos los días de todos los pares; en el VPS es trabajo de CPU de unos minutos. Va en secuencia, con un `await` entre días, para que los ticks sigan fluyendo.
- Periodos lentos largos (D1 500) necesitan más histórico D1 del que tienen algunos brokers: ahí el estado D1 queda vacío.
- Las Stats cambian tras el primer despliegue aunque no se toquen las EMAs: los días anteriores a la 096 se recalculan con la nueva regla de toque. Es lo que se busca.

## Maqueta
https://claude.ai/artifact/BCHrviBwvfE296WFd7t8Ho — tableros: 1 panel de ajustes con la sección EMAs · 2 confirmación tras una edición · 3 valor rechazado y recálculo en marcha (leyenda y columnas con los periodos nuevos) · 4 móvil.
