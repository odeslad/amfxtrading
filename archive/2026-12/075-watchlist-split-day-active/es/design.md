# 075 — Watchlist: pantalla dividida, día de la lista y entrada activa · Diseño

> Requisitos: [requirements.md](requirements.md)

## Enfoque
Mismas reglas y repaso que 073/074, nada guardado. La lista de un día pasado es el repaso de cada par con velas M5 ese día, leído una vez por REST. La marca de entrada activa es un indicador en las filas en vivo de hoy. La pantalla dividida es solo maquetación.

## Backend
### `watchlist/watchlist.ts`
- `active: boolean` en `WatchlistRow`: la vela de cruce de la última señal es la vela M5 que acaba de cerrar, es decir `state.m5Time === lastSignal.crossAt + 5 min` (la vela en curso es la siguiente al cruce). La hora de cruce sale del último registro de `daySignals`. Falso en un día pasado.
- `getWatchlistOfDay(day)`: los `(broker, symbol)` distintos con velas M5 en `[day, day + 24 h)`, cada uno repasado con `replayDay(m5, h1, day, dayEnd)` (el cargador de la 074); una fila por cada par con entrada al final del día, con el último cierre del día como precio y las EMAs cerradas tal cual (sin el paso de EMA en vivo). Mismos campos que las filas de hoy (`dayR`, `daySignals`, …), `active: false`.
- Los repasos van de cuatro en cuatro pares (6,4 s para 49 pares por el túnel, 26 s de uno en uno).

### `routes/watchlist.ts`
`GET /watchlist?day=YYYY-MM-DD`: hoy o sin `day` → las filas en vivo como ahora; un día pasado → `getWatchlistOfDay`; un día mal formado → 400 (el mismo parser que `/detail`).

## Frontend
- `useWatchlist(day)`: hoy → REST + WS `watchlist` como ahora; un día pasado → una llamada REST, sin WS.
- `WatchlistPage`:
  - un `IsoDateInput` `Day` el primero de los filtros (por defecto hoy, sin guardar: la página abre en hoy); la nota dice `Day dd/mm from HH:00 · N pairs · live` o `· at 23:00 close`.
  - abrir el detalle desde una fila pone su día al de la lista; el detalle conserva su propio selector.
  - escritorio (`min-width: 769px`) con detalle abierto: la página pasa a una columna de alto fijo (la ventana menos la cabecera), lista `flex: 2`, detalle `flex: 1`, cada uno con `overflow-y: auto` y cabeceras de tabla fijas; sin detalle, la lista como ahora. Móvil: un scroll como ahora.
- `WatchlistTable`: un `StatusDot` naranja parpadeante (`pending`, el pulso de 0,7 s del sistema de diseño) tras el símbolo cuando `row.active`, con `aria-label="Entry active"`; también en la tarjeta.

## Flujo de datos
Hoy: ticks → estado en vivo → WS `watchlist` (con `active`). Día pasado: velas → `GET /watchlist?day` → lista. Detalle: sin cambios (074).

## Archivos
- backend: `src/watchlist/watchlist.ts`, `watchlist.test.ts`, `src/routes/watchlist.ts`, `watchlist.test.ts`
- frontend: `src/features/watchlist/{useWatchlist.ts, WatchlistPage.tsx, WatchlistPage.module.css, WatchlistTable.tsx, WatchlistTable.module.css, SignalDetailPanel.module.css}`
- Sin cambios en la BD, sin dependencias nuevas, sin cambios en el contrato con el EA.

## Riesgos
- Un día pasado repasa todos los pares (~30 por broker × brokers): alrededor de un segundo por broker en serie; aceptable para una consulta puntual, con `Loading`.
- La división necesita que la página conozca el alto de la ventana bajo la cabecera de la app; se comprueba con `AppLayout`.

## Maqueta
Aprobada: https://claude.ai/artifact/8VvDbHFznjYgZFvqJiB7vp
- Desktop · split view (list 2/3 · detail 1/3), day selector, active entry
- Desktop · list of a past day (no live, no active mark)
- Mobile · one scroll, as today
