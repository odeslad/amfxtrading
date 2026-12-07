# 087 — Filtro de pares de la watchlist · Diseño

## Enfoque
Solo frontend. Los pares apagados se guardan en el dispositivo, por broker, como los demás filtros de la watchlist: `useLocalStorage('watchlist.pairsOff', {})` con un `Record<broker, string[]>`. Las filas se filtran después de los filtros de broker y visibilidad y antes de `rowFrom`, así que el Total R lo sigue.

## Cambios
- **`shared/ui/PairPicker`** (nuevo): las fichas con el contador "N of M on" y All / None, movidas de `features/engine/EnginePairs.tsx` (spec 086). Props: `pairs`, `pairsOff`, `onChange` y `title` opcional (el nombre del broker en la barra). Se exporta desde `shared/ui` y aparece en `/dev/ui`. Sustituye a `EnginePairs`; Engine › Settings se ve y funciona igual.
- **`features/watchlist/WatchlistPairsFilter.tsx`** (nuevo): el control **Pairs** en la barra de filtros (`Button` sm outlined, "All" o "16/21", en naranja mientras haya algún par apagado) y el `FilterPanel` con título Pairs, con un `PairPicker` por broker mostrado (solo el elegido si Broker no es All). Reset vuelve a encender todos los pares de los brokers mostrados. Pares de un broker = `useVisibility().activeSymbols[broker]`.
- **`WatchlistPage.tsx`**: guarda `pairsOff`, filtra las filas (`!pairsOff[row.broker]?.includes(row.symbol)`) y pinta el control junto a Broker. En móvil la barra de filtros pasa de línea.
- **Pestaña Stats** (añadida tras la tarea 2): `WatchlistStats` muestra el mismo `WatchlistPairsFilter` junto a Broker con la misma elección guardada; las señales de los pares apagados se quitan antes de `dayTotals` / `pairTotals`. Las funciones del filtro viven en `features/watchlist/pairsFilter.ts`.
- Sin cambios en backend, BD ni WS. El detalle de la señal no se toca.

## Flujo de datos
Almacenamiento del dispositivo → `WatchlistPage` → filas filtradas → tabla y Total R.

## Riesgos
- El símbolo cambia de mayúsculas entre brokers (Darwinex en minúsculas): comparar con `sameSymbol`.
- Un par apagado que luego se desactiva en Visibility se queda guardado; no molesta, simplemente no coincide nunca.

## Maqueta
https://claude.ai/artifact/MVdjpwMkvW4uLQshFMDmJf — aprobada. Pantallas: 1 barra de filtros de escritorio con pares apagados · 2 panel Pairs de escritorio (un bloque por broker) · 3 filtros y panel a todo el ancho en móvil.
