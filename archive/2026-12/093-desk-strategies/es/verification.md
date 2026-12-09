# 093 — Estrategias en Desk · Verificación

| Tarea | Mecanismo | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | ✅ | `npx eslint` limpio en los ficheros nuevos; `npx vitest run src/features/strategies` 3/3 (`inPause`: horario abierto, pausa, fin de pausa más tarde); `npm run build` ok. Añade además `IconEdit` a `shared/ui/icons.tsx` (no había lápiz). | 2,5 | 2 |
| 2 | lint + build + vitest | ✅ | Las filas de la Watchlist, el detalle de señales y Stats cuentan solo los pares de la variante, desde su hora, fuera de la pausa de la estrategia y con su target; el pie muestra "· n in pause". Test de `statsMath` para la pausa (11/11). Quitadas las claves del dispositivo `watchlist.from/target/pairsOff` y `WatchlistPairsFilter`. El recuento de la pausa va en el pie de la lista, no en cada fila. | 1,5 | 1 |
| 3 | lint + build + vitest | ✅ | Engine › Settings: barra de estrategia con ✎ (panel de variantes) arriba; una cuenta conserva on/off, variante, riesgo y spread saving, guardados con `PUT /engine/accounts/:broker`; la tabla muestra la variante en lugar de From / Target / pausa / spread. La variante de la cuenta se lee del `accounts` de cada variante (backend sin cambios). 22/22 tests. | 1,5 | 1 |
| 4 | manual (validación del usuario) | ✅ | Frontend subido y desplegado (`index-Dllx8gqz.js`); la revisión del usuario vio que el panel de variantes listaba brokers ocultos (arreglado, `6d09329`) y que los pares por broker confundían, lo que llevó a la spec 094 (una lista de pares por variante). Validada junto con la 094: "ok". | 0,5 | 0,5 |
| 5 | manual | ✅ | Cerrada y archivada con la 094. | 0,1 | 0,1 |

**Total**: Est 6,1 SP · Real 4,6 SP. Calibración: la UI compartida y la API de la 092 dejaron solo el cableado; el coste real fue la duda de modelo que salió al revisar en producción.
