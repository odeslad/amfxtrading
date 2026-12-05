# 074 — Watchlist: detalle de señales · Diseño

> Requisitos: [requirements.md](requirements.md)

## Enfoque
El detalle reutiliza el repaso del día de la watchlist (spec 073): mismas velas, mismas reglas, nada guardado. `replayDay` aprende a guardar todas las señales del día, no solo la última, y un endpoint nuevo repasa un par en un día elegido. El frontend abre un panel bajo la lista que pide ese endpoint y vuelve a pedirlo cuando el par de hoy cierra una vela de M5.

## Backend
### `watchlist/watchlist-rules.ts` (puro)
- Nuevo `SignalRecord { crossAt, price, stop, stoppedAt, best, bestAt }` (horas = apertura de vela en el reloj de las velas; `stoppedAt` null mientras sigue abierta).
- `replayDay` guarda una lista `signals: SignalRecord[]`: una señal nueva entra con `bestAt = crossAt`; cada vela posterior avanza el **último** registro abierto (`advanceSignal`), pone `bestAt` cuando se mueve `best` y `stoppedAt` la primera vez que toca el stop. Una señal nueva deja la anterior donde estaba (deja de moverse), como ya hace la lista con `lastSignal`.
- `DayReplay` añade `signals` y `lastCandle { close, m5Against }` (para el resultado). La watchlist en vivo sigue usando `entry.lastSignal`: su comportamiento no cambia.
- Un parámetro `dayEnd` (opcional) para el repaso al final de un día pasado.

### `watchlist/watchlist.ts`
`getSignalDetail(broker, symbol, day)`:
- `dayStart` = `day` a las 00:00 en el reloj de las velas (medianoche del broker = 23:00 de Madrid, como `d1_time`), `dayEnd` = +24 h.
- Carga M5 y H1 desde `dayStart − 300` barras hasta `dayEnd` (el mismo `loadCandles`, con límite superior) y llama a `replayDay`.
- Devuelve `{ hasData, joined: { at, direction } | null, signals: SignalDetail[] }`, donde `hasData` = hay alguna vela M5 dentro del día, y cada `SignalDetail` = registro + `riskPips`, `mfeR`, `mfePips`, `r`, `resultPips`, `open` (última señal sin stop). El precio del resultado es el bid para hoy (del estado en vivo si el par lo tiene) o el último cierre del día; la R sigue `signalR` (nunca por debajo de −1, `null` si tocó el stop y M5 vuelve a estar en contra), los pips con el mismo `pipOf` que la lista.

### `routes/watchlist.ts`
`GET /watchlist/detail?broker=&symbol=&day=YYYY-MM-DD` → 200 con el objeto anterior; 400 si falta un parámetro o está mal. Detrás de `requireAuth` como la lista. Las horas salen como ISO.

## Frontend
- `features/watchlist/useSignalDetail.ts`: carga `GET /watchlist/detail` para `{broker, symbol, day}`; si `day` es hoy, recarga con el mensaje WS `candle` de ese broker, símbolo y `M5` (ya llega a todos) y con `subscribeResync`.
- `WatchlistTable`: un `IconButton` (≡) antes del símbolo (también en la tarjeta); activo en naranja para el par que se muestra; llama a `onDetail(broker, symbol)`.
- `SignalDetail.tsx` + `.module.css` bajo la lista (`Section` con acento superior):
  - título, `IsoDateInput` (por defecto hoy), `Select` de broker (brokers visibles), `Select` de par (pares activos del broker, la misma fuente que el gráfico), `IconButton` de cerrar;
  - línea de cabecera: "Joined at HH:MM · SIDE · N signals · updates at every M5 close" (lo último solo para hoy) o "Did not join the watchlist";
  - `Table` con #, Cross, Side (BUY verde · SELL rojo: la tendencia de H1 puede girar y el par volver a entrar en el otro sentido el mismo día), Entry, Stop, 1R, Exit (`stop HH:MM` rojo, `next HH:MM` gris, `23:00` gris en un día pasado, `opened` naranja), MFE (R, colores de la lista), MFE p, MFE at, Result (R · pips); `renderCard` para móvil como en la maqueta;
  - `EmptyState` para "No signal that day" y "No data for that day"; `Loading` mientras carga.
- Horas como en la lista (reloj de las velas − 1 h = Madrid). El estado del panel vive en `WatchlistPage` (no se guarda); el botón de la fila solo rellena los selectores.

## Flujo de datos
velas (BD) → `GET /watchlist/detail` → panel. Hoy: WS `candle` (M5, ese par) → recarga.

## Archivos
- backend: `src/watchlist/watchlist-rules.ts`, `watchlist-rules.test.ts`, `watchlist.ts`, `watchlist.test.ts`, `src/routes/watchlist.ts`
- frontend: `src/features/watchlist/{useSignalDetail.ts, SignalDetail.tsx, SignalDetail.module.css, WatchlistTable.tsx, WatchlistTable.module.css, WatchlistPage.tsx}`
- Sin cambios en la BD, sin dependencias nuevas, sin cambios en el contrato con el EA.

## Riesgos
- Un día pasado carga ~600 velas M5 + ~324 H1 por petición: barato; sin caché.
- El resultado de hoy usa el bid en vivo solo si el par está en el estado en vivo; si no, la última vela cerrada (unos minutos de retraso).

## Maqueta
Aprobada: https://claude.ai/artifact/CNvhko2n13goPNS5z4Cusd
- Desktop · list + signal detail
- Mobile · detail as cards
- Desktop · no signal / no data
