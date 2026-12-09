# 098 — Icono de giro de H1 en la fila de la watchlist · Diseño

## Enfoque
Solo frontend. La fila ya trae `daySignals` (cada una con su `direction`) y su `direction` actual, así que `turnedFrom(row)` en `watchlistFormat.ts` devuelve el lado contrario cuando alguna señal del día va al revés y, si no, null. `WatchlistTable` pinta un `TurnMark` pequeño junto al lado, en la columna de la tabla y en la tarjeta móvil: un símbolo de giro dorado (↻), sin caja, con `title` y `aria-label` "H1 trend turned today: earlier signals were SELL". El icono lee la fila antes del filtro de la variante, así que el giro se ve aunque la variante descarte las señales anteriores.

## Archivos
- `frontend/src/features/watchlist/watchlistFormat.ts` (+ test): `turnedFrom`.
- `frontend/src/features/watchlist/WatchlistTable.tsx` y su `.module.css`: `TurnMark`.
- `frontend/src/features/watchlist/WatchlistPage.tsx`: la fila de la variante conserva todas las `daySignals` del día para la marca.

## Riesgos
Ninguno para otras capas; el contrato con el backend no cambia.

## Maqueta
https://claude.ai/artifact/CYoVv3LCyzuUJF9MfTRuzX — tableros: 1 tabla de escritorio con el tooltip abierto · 2 tarjeta móvil.
