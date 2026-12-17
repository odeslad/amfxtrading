# 102 — El «list» del engine es la watchlist · Diseño

## Enfoque

### A. «List» sale de las Stats de la watchlist (AC 1–6) · frontend, y después limpieza del backend

Engine Stats deja de leer un resultado de la lista por operación. Pide los mismos datos que usan las Stats de la watchlist (`GET /watchlist/stats`, que ya existe) y calcula «list» con las mismas funciones (`dayTotals`, `summaryOf` de `watchlist/stats/statsMath.ts`), de modo que las dos pantallas no pueden discrepar:

- Para cada cuenta del engine a la vista, las señales de su broker se filtran por su variante (pares, hora From) y se valoran con la pausa y los TP de la estrategia: el filtro que las Stats de la watchlist ya construyen para la variante de un desk. Esa pieza sale de `WatchlistStats.tsx` a una función compartida para que las dos pantallas usen una sola copia.
- «All» suma los totales por día de las cuentas (AC 3).
- El porcentaje de aciertos y la media por operación de la lista son sobre las señales de la lista, no sobre las operaciones del engine.
- El mensaje de vacío solo sale cuando no hay ni operaciones del engine ni señales de la lista (AC 4).
- La nota bajo la gráfica se reescribe (AC 6).

La pantalla conserva su distribución: mismas fichas, misma gráfica con la marca de la lista. Solo cambian el origen de los números «list» y el texto de la nota.

Backend, cuando el frontend ya no los lea: `engine-stats.ts` deja de buscar en `watchlist_day_signals` y quita `listR`, `listMfeR` y `listD1State` de cada operación.

### B. Los días guardados conservan todas las señales (AC 7–11) · backend

- `replayDay` sigue la última señal hasta el final del día aunque el par haya salido de la lista: hoy su stop y su mejor precio dejan de seguirse cuando gira la tendencia de H1. La señal se valora como cualquier otra: −1R si se alcanzó su stop; si no, al precio de la siguiente señal o al cierre del día.
- El guardado deja de pasar por las filas de la lista. Un nuevo `getSignalsOfDay(day, periods)` en `watchlist.ts` repite cada par y devuelve sus señales esté o no el par en la lista al cierre. `getWatchlistOfDay` (lo que la Watchlist enseña de un día pasado) sigue devolviendo solo los pares de la lista (AC 9).
- Un recálculo al desplegar: la clave guardada con cada día (`watchlist_days.periods`) gana una versión de reglas (`…·20/50 #2`). Todos los días guardados tienen la clave antigua, así que la comprobación de arranque que ya existe (`needsRecompute`) lanza el recálculo que ya existe (spec 097): avance por WebSocket, todos los días sustituidos en una transacción, nada tocado si falla, y vuelve a empezar en el siguiente arranque si se interrumpe.

Sin cambios en la base de datos, sin dependencias nuevas, sin cambios en el contrato con el EA.

## Maqueta

Ninguna pantalla gana ni pierde piezas: Engine Stats conserva sus fichas y su gráfica, y solo cambia el texto de la nota. Propuesta: esta spec no lleva maqueta. Si se quiere una, es la pantalla actual de Engine Stats con la nota nueva.

## Ficheros

| Fichero | Cambio |
|---|---|
| `backend/src/watchlist/watchlist-rules.ts` | `replayDay` sigue la última señal aunque no haya entrada |
| `backend/src/watchlist/watchlist.ts` | `getSignalsOfDay` |
| `backend/src/watchlist/watchlist-store.ts` | Guarda desde `getSignalsOfDay`; clave con versión |
| `backend/src/engine/engine-stats.ts` | Quita el resultado de la lista por operación (al final) |
| `frontend/src/features/watchlist/stats/` | El filtro del desk como función compartida |
| `frontend/src/features/engine/stats/` | `useEngineStats`, `engineStatsMath`, `EngineStats`, fichas: la lista desde las stats de la watchlist |
| Tests | `watchlist-rules`, `watchlist-store`, `engine-stats`, `engineStatsMath`, `statsMath` |
| `backend/docs/architecture.md`, `.claude/CLAUDE.md` | Los días guardados y qué es «list» |

## Orden

1. Backend B y su recálculo, desplegado solo.
2. Frontend A, desplegado cuando el usuario lo pida.
3. Limpieza de `engine-stats.ts` en el backend, desplegada al final.

## Riesgos

- **Las Stats de la watchlist se moverán** tras el recálculo: más señales, la mayoría perdedoras. Es lo esperado; es el fallo que se arregla.
- **El recálculo tarda minutos** y carga la base de datos mientras corre, como en cualquier cambio de periodos. Desplegar fuera de las horas de más actividad de la sesión.
- **`replayDay` es compartida con la watchlist en vivo.** Un par que salió de la lista no se muestra, así que nada visible cambia y el engine oye las mismas señales; los tests de las reglas lo vigilan.
- **«List» y el engine ya no cubren las mismas operaciones.** Un día con el engine apagado, o una señal que se saltó por el spread, cuenta en «list» y no en el engine. Esa es la diferencia que la pantalla debe enseñar.

## Encontrado al preparar esta spec y no tratado

Repitiendo cada una de las 152 operaciones del engine (demo, del 2026-12-07 al 12-16) sobre su día con los periodos de entonces, 26 no están en la repetición: 8 se oyeron con la regla vigente antes de la spec 096 (comprobado: una repetición con la regla antigua las da, entre ellas la venta de USDJPY de las 18:05 del 2026-12-08), 1 es posterior al cambio de periodos y 17 están a una vela de M5 de la señal repetida o no aparecen. Para esas 17 la causa probable, sin demostrar, es que el engine oye la señal sobre la vela hecha con ticks (spec 025) y la vela del EA la sustituye un minuto después; en 9 de ellas el precio que anotó el engine no es el cierre guardado hoy. Con «list» igual a la watchlist esto no rompe la comparación, pero significa que el engine puede tener algunas operaciones que la watchlist guardada no tiene. Queda para una spec posterior si el usuario quiere zanjarlo.
