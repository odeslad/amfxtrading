# 112 — Histórico de Forex Tester en Backtest · Diseño

## Enfoque

El histórico va a la tabla `candles` que ya existe, con el nombre de broker `forextester`. Backtest ya pide las velas por nombre de broker, par y temporalidad (`GET /candles`), busca igual la primera y la última vela para Random, y las sesiones guardadas no comprueban el broker contra `brokers.json`. Así que nada del replay cambia: el trabajo es cargar bien las velas, enseñar el nombre solo en Backtest y dejarlo fuera de los dos procesos de fondo que listan brokers desde `candles`.

Sin cambio de esquema y sin dependencias nuevas.

## Lo comprobado antes de diseñar

- **Convención de hora.** Las velas guardadas llevan el reloj del broker como si fuera UTC. La vela H1 guardada de FTMO del 6 de julio de 2026 a las 08:00 (apertura 1,1433, máximo 1,14332, mínimo 1,14229, cierre 1,14237) es la línea de las 05:00 GMT del archivo (1,14328, 1,14332, 1,14228, 1,14235); la de FTMO del 19 de enero de 2026 a las 09:00 es la de las 07:00 GMT del archivo. Hora guardada = GMT + 3 h en verano, + 2 h en invierno.
- **Forma de las temporalidades altas de los brokers.** FTMO guarda H4 a las 00, 04, 08, 12, 16 y 20, D1 a las 00:00 de lunes a viernes, y W1 en el domingo a las 00:00 que empieza la semana.
- **Los archivos.** `five/eurusd_5m.csv` 871 723 velas, `five/eurusd_15m.csv` 290 623, `five/eurusd_1h.csv` 72 665; todos con 5 decimales, ninguna línea con el máximo por debajo del mínimo o fuera de la apertura y el cierre.

## Backend

### `src/services/forextester.ts` (nuevo, funciones puras, con tests)

- `parseLine(line)` → `{ symbol, time (ms GMT), open, high, low, close }`; lanza error con una línea que no es una vela (número de columnas incorrecto, fecha u hora mal, precio no numérico, máximo bajo el mínimo). La cabecera la salta quien llama.
- `brokerOffsetHours(gmtMs)` → 3 mientras Nueva York está en horario de verano (del segundo domingo de marzo a las 07:00 GMT al primer domingo de noviembre a las 06:00 GMT), 2 en otro caso. Hora guardada = GMT + ese desfase.
- `aggregate(h1, timeframe)` construye H4, D1 y W1 desde las velas H1 ya en hora guardada: H4 agrupa por bloque de 4 horas desde las 00:00, D1 por fecha, W1 por semana y se guarda en el domingo a las 00:00 anterior a su lunes. Apertura de la primera hora, cierre de la última, máximo más alto, mínimo más bajo. Un grupo se conserva tenga las horas que tenga (viernes cortos y festivos también existen en los brokers).

### `scripts/load-forextester.ts` (nuevo)

`npx tsx --env-file=.env scripts/load-forextester.ts <carpeta>` (por defecto `../data/forextester/five`). Previsto para lanzarse desde un PC por `scripts/db-tunnel.ps1`; en la tarea 5 el túnel se cortó con 1,26 millones de filas, así que se lanza **en el servidor**, con los CSV copiados a `C:\amfxtrading\data\forextester\five` (ignorado por git, el deploy lo conserva) y la sesión SSH abierta mientras dura: un proceso lanzado desde una sesión muere con ella.

1. Lee `<par>_5m.csv`, `<par>_15m.csv` y `<par>_1h.csv` de cada par que haya en la carpeta; si falta uno de los tres, la carga se detiene antes de escribir.
2. Convierte las horas y construye H4, D1 y W1 desde H1.
3. En **una transacción** (tiempo máximo subido a 15 minutos): borra las velas de `forextester` de ese par e inserta las seis temporalidades en lotes de 5 000. Un fallo deja lo que había.
4. Imprime por temporalidad el número de velas y la primera y la última fecha.

Unos 1,26 millones de filas para el EURUSD.

### `src/services/data-providers.ts` (nuevo)

`DATA_PROVIDERS = ['forextester']` e `isDataProvider(broker)`. (Previsto como `src/config/data-providers.ts`; `src/config.ts` es un archivo, así que vive con los servicios.) Se usa en:

- `swing/swing-store.ts` › `swingPairs()` y `watchlist/watchlist.ts` › `replayPairsOfDay()`: los dos sitios que listan brokers desde `candles`. Sin esto, Swing y los días guardados de la watchlist calcularían un EURUSD de `forextester`.
- `watchlist/watchlist-store.ts` › `candleDaysSince()` (encontrado en la tarea 3): lista los días que tienen velas M5. En un primer llenado, o si alguna vez se vaciaran los días guardados, el histórico del proveedor le haría repetir todos los días hasta 2015.
- `routes/symbols.ts` › `GET /symbols/spread`: para un proveedor de datos responde el spread medio de ese par en el primer broker de `brokers.json` que tenga uno (`null` si ninguno), en vez de buscar ticks que el proveedor nunca tiene.

`GET /symbols` sin `broker` ya responde los pares de todos los brokers juntos; el EURUSD está de todos modos, así que no necesita cambio.

### No se toca

`GET /candles`, `/backtest-sessions`, `/health`, `/balances`, Settings › Data (las filas de `candle_sync` solo existen para brokers de `brokers.json`), el watcher de sincronización (solo borra velas de su propio broker).

## Frontend

`features/backtest/BacktestPage.tsx`:

- La lista de brokers es hoy la de los brokers de `/balances` que están visibles. Después de ella, la página pide `GET /symbols?broker=forextester`; si la respuesta trae pares, `forextester` se añade al final de la lista. Sin velas, no aparece (AC 10).
- El nombre vive en una constante (`BACKTEST_PROVIDER`) en `features/backtest/`.
- Pares, fecha, Random, spread, panel de sesiones: sin cambios. El panel de sesiones ya abre una sesión solo si su broker está en esa lista, así que las sesiones de `forextester` se abren y el resto se comporta como hoy.

Nada más en el frontend lista `forextester`: Charts, Journal y el resto toman sus brokers de `/balances` o del WebSocket.

## Maqueta

El único cambio visible es una línea más en el selector de broker de la barra de Backtest (solo escritorio; Backtest no tiene versión móvil). El usuario lo aprobó sin maqueta (19-dic-2026): `forextester` es una opción más del selector, dibujada como los brokers reales.

## Flujo de datos

Archivos CSV (PC) → cargador → `candles` (broker `forextester`) → `GET /candles` → Backtest. No interviene ningún EA, pipe, archivo de bridge ni mensaje de WebSocket; el contrato EA ↔ backend no cambia.

## Archivos

| Capa | Archivo |
|---|---|
| backend | `src/services/forextester.ts` + test (nuevo) · `scripts/load-forextester.ts` (nuevo) · `src/services/data-providers.ts` (nuevo) · `src/swing/swing-store.ts` · `src/watchlist/watchlist.ts` · `src/watchlist/watchlist-store.ts` · `src/store/spreads.ts` · `src/routes/symbols.ts` · `docs/architecture.md` |
| frontend | `src/features/backtest/BacktestPage.tsx` (+ una constante) |
| repo | `.gitignore` (`data/forextester/`) · `.claude/CLAUDE.md` |

## Riesgos

- **Cambio de invierno a verano.** La regla del desfase sale de dos días, uno de cada estación. La verificación del cargador compara las velas H1 guardadas de `forextester` con las de FTMO en las semanas de los cuatro cambios que caen dentro del histórico de FTMO (noviembre de 2025, marzo de 2026, y los europeos de octubre de 2025 y marzo de 2026, cuando Europa y Nueva York van con una hora de diferencia): máximos y mínimos deben caer en las mismas horas.
- **Falta la tarde del domingo.** Hasta junio de 2026 las dos o tres primeras horas de cada semana no están en los archivos, así que la primera D1 y la primera H4 de esas semanas no las incluyen y la apertura del lunes es algo más tardía que en un broker. Aceptado (fuera de alcance).
- **Que aparezca después otra lista de brokers desde `candles`.** Cualquier código nuevo que liste brokers desde `candles` debe saltarse los proveedores de datos; queda anotado en `architecture.md`.
- **Tamaño.** `candles` crece en unos 1,26 millones de filas. El cargador se lanza una vez, fuera de trabajo sensible al mercado; la inserción va por el túnel en lotes.
- **Script antiguo.** `scripts/import-histdata.ts` carga histórico de terceros en brokers reales, contra la regla de hoy (velas solo desde MT4). Aquí no se usa; quitarlo queda a decisión del usuario.
