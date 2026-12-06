# 076 — Watchlist: estadísticas del Day R · Diseño

## Enfoque
Guardar, una vez por día cerrado, el resultado de cada señal que ya calcula la lista de un día pasado (`getWatchlistOfDay` → `WatchlistRow.daySignals`). El endpoint de stats devuelve esas señales guardadas para un rango de fechas y un broker; el frontend aplica From y Target con las mismas funciones que usa la lista (`crossedFrom`, `withTarget` en `watchlistFormat.ts`) y las suma por día o por par. Unas solas reglas en un solo sitio: las stats nunca pueden contradecir a la lista.

### Alternativas consideradas
- **Calcular al pedir** (reconstruir cada día del rango): sin tabla nueva, pero ~6 s por día → minutos para 30 días. Descartada.
- **Guardar el Day R ya sumado por configuración**: rápido, pero cada valor nuevo de From/Target pediría otro relleno. Descartada: guardar por señal deja cualquier filtro al momento.

## db
Migración `NNN_watchlist_stats` (SQL a mano):

- `watchlist_days` — `day` (timestamp, PK: medianoche del broker en el reloj de las velas), `stored_at`. Una fila significa "este día está guardado", aunque no tuviera señales; un día sin fila no tiene datos (fin de semana, sin velas) → sin barra (CA 9).
- `watchlist_day_signals` — `id`, `day` (FK → `watchlist_days`, en cascada), `broker`, `symbol`, `cross_at`, `r`, `mfe_r` (nulo posible), `risk_pips`. Índice `(day, broker)`.
- `watchlist_stats_configs` — `id`, `user_id` (FK), `name`, `position`, `broker` (nulo = todos), `from_hour` (por defecto 23 = día entero), `target` (por defecto 0 = Off), `range_days` (por defecto 30), `updated_at`. Mismo patrón que `split_layouts` (spec 063).

## backend
- `watchlist/watchlist-store.ts` (nuevo):
  - `storeDay(day)`: `getWatchlistOfDay(day)` → en una transacción borra e inserta la fila de `watchlist_days` del día y sus señales.
  - `fillMissingDays()`: los días con velas M5 (sin contar el día en vivo) que no tienen fila en `watchlist_days`, del más antiguo al más nuevo, guardados uno a uno. Corre al arrancar (es el relleno único del CA 8, y además repara un día perdido con el backend caído) y tras cada cierre de día.
  - Cierre de día: `fillMissingDays()` corre cada 5 minutos; un día cuenta como cerrado cuando ya hay velas M5 de un día posterior: su última vela la guarda el primer tick tras el cambio de día (spec 025), así que un viernes se guarda cuando vuelve a abrir el mercado (domingo 23:00 Madrid). Tras el primer relleno solo mira los días posteriores al último guardado.
- `GET /watchlist/stats?from=&to=&broker=` → `{ days: string[], signals: { day, broker, symbol, crossAt, r, mfeR, riskPips }[] }`; `days` lista los días guardados del rango para que el frontend distinga "0R" de "sin datos". Validado con `parseDay` (400).
- `GET /watchlist/stats-configs`, `PUT /watchlist/stats-configs` (sustituye la lista del usuario, como `/split-layouts`).
- ¿Tras `FEATURE_WATCHER`? No: solo lee velas y escribe sus propias tablas. El relleno se salta cuando `FEATURE_WS_BROADCAST === 'false'`, para que un backend local no escriba en la BD de producción.

## frontend
- `WatchlistPage`: tercera pestaña `Stats` (`Watchlist | Stats | Schemas`).
- `features/watchlist/stats/`:
  - `useWatchlistStats(range, broker)` — carga.
  - `useStatsConfigs()` — lista, guardar como, renombrar, borrar (guardado automático con `PUT`).
  - `statsMath.ts` — puro: filtra por From (`crossedFrom`), aplica Target (`withTarget`), suma por día / por par, resumen (total, media/día, positivos, negativos, mejor, peor). Con tests.
  - `DayRChart.tsx` — barras verticales por día; `PairRChart.tsx` — barras horizontales por par. Divs con CSS Modules (sin librería de gráficos ni dependencia nueva), como en la maqueta.
  - `StatsSummary.tsx` con `StatTile`/`StatStrip`; filtros con `Select`, `IsoDateInput`, `Segmented`, `Button` de `shared/ui`.
- Móvil: filtros en una hoja inferior `SidePanel`, resumen bajo el gráfico (CA 10).

## Flujo de datos
velas → (cierre de día / arranque) `storeDay` → `watchlist_day_signals` → `GET /watchlist/stats` → `statsMath` (From, Target, sumas) → gráficos + resumen.

## Riesgos
- El relleno del primer despliegue reconstruye cada día pasado con velas (~6 s cada uno, 4 workers): unos minutos de carga en la BD en segundo plano. Va día a día y deja trazas del avance.
- Si más adelante cambian las reglas de la lista, los días guardados conservan los resultados antiguos; un cambio de reglas debe vaciar `watchlist_days` para que el relleno los recalcule (anotado en el código).
- Sin cambios en el contrato EA ↔ backend.

## Maqueta
https://claude.ai/artifact/5L9namdSrMckERRbNJP2nc — aprobada el 2026-12-05.
- Escritorio · pestaña Stats, Por día (selector de configuración con Guardar como / Renombrar / Borrar, rango, broker, From, Target, Por día / Por par, resumen, barras por día con hover).
- Escritorio · pestaña Stats, Por par (barras horizontales, de mejor a peor).
- Móvil · gráfico a todo el ancho, resumen debajo, filtros en hoja inferior.
