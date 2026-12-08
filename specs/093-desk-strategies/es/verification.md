# 093 — Estrategias en Desk · Verificación

| Tarea | Mecanismo | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | ✅ | `npx eslint` limpio en los ficheros nuevos; `npx vitest run src/features/strategies` 3/3 (`inPause`: horario abierto, pausa, fin de pausa más tarde); `npm run build` ok. Añade además `IconEdit` a `shared/ui/icons.tsx` (no había lápiz). | 2,5 | 2 |
| 2 | lint + build + vitest | ✅ | Las filas de la Watchlist, el detalle de señales y Stats cuentan solo los pares de la variante, desde su hora, fuera de la pausa de la estrategia y con su target; el pie muestra "· n in pause". Test de `statsMath` para la pausa (11/11). Quitadas las claves del dispositivo `watchlist.from/target/pairsOff` y `WatchlistPairsFilter`. El recuento de la pausa va en el pie de la lista, no en cada fila. | 1,5 | 1 |
