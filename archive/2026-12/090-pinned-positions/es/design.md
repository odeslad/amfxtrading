# 090 — Posiciones fijadas en el menú lateral · Diseño

## Enfoque
Solo frontend, sin cambios en el backend.

- **Feed en vivo para toda la app**: `useLivePositionsFeed()` pasa de `JournalPage` a `AppLayout`, así el almacén de posiciones en vivo se alimenta en cualquier pantalla (también el gráfico). Es el mismo snapshot REST + flujo WS `positions`; el almacén ya solo publica cuando cambia algo visible (spec 019).
- **Fijadas** (`lib/pinnedPositions.ts`): una lista de `posKey` (`broker:ticket`) en `useLocalStorage` con la clave `positions.pinned`, con `isPinned` / `togglePin`. Las fijadas cuyo ticket ya no reporta su broker se quitan, solo cuando ese broker ha enviado su lista (así una recarga no las borra antes de que llegue el feed).
- **`PinnedPositions`** (`app/layout/`): abajo del menú lateral de escritorio; lee las filas fijadas con `useLivePositionsByKeys`. Oculto con el menú plegado; al pasar el ratón cada fila muestra el símbolo (verde = compra, rojo = venta) y el P&L (verde / rojo, moneda de la cuenta: profit + swap + comisión) en una línea, el broker debajo. Clic → `/chart?broker=…&symbol=…`. Sin fijadas no se dibuja nada.
- **Journal › Positions**: una primera columna con chincheta (gris / naranja) que fija o suelta; en las tarjetas de móvil, un botón de chincheta.
- **Menú contextual del gráfico**: `positionSection` añade `Pin` / `Unpin` para posiciones de mercado (no órdenes).

## Riesgos
- Mover el feed al layout mantiene una llamada REST por carga de la app y el handler WS activo en todas partes; cuesta lo mismo que tener Journal abierto.

## Archivos
`app/layout/AppLayout.tsx` + CSS, `app/layout/PinnedPositions.tsx` + CSS (nuevo), `lib/pinnedPositions.ts` (nuevo), `features/journal/JournalPage.tsx`, `OpenPositions.tsx`, `PositionCard.tsx`, `features/chart/chartMenu.ts` + `ChartPage.tsx` (handler).

## Maqueta
https://claude.ai/artifact/22VjR3m9biZb7gnSuVJ21c — aprobada. Vistas: 1 menú plegado (vacío) y al pasar el ratón · 2 columna de chincheta en Journal · 3 menú contextual del gráfico.
