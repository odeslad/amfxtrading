# 069 — Week y Month P&L, y columnas de Accounts · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build | `npx prisma generate` · `npm run build` | ✅ | Cliente generado, tsc limpio. Columna `TEXT[] DEFAULT ARRAY[]::TEXT[]` como `hiddenBrokers` (las listas de Prisma no generan NOT NULL, así `migrate diff` sale vacío) | 0.5 / 0.25 — copiado el patrón de la spec 024 |
| 2 | vitest + lint + typecheck + build | `npx vitest run` (day-pnl, trading-day) · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` | ✅ | 21 tests de los dos archivos (3 nuevos de límites de semana y mes, con verano y cambio de año; 5 nuevos: inicio guardado del lunes, foto de la víspera, inicio tardío con inicios anteriores, operaciones por periodo, sin día vivo) | 3.5 / 1.5 — el store del día ya tenía la forma. `npm test` completo: 289/290, el fallo fue `notebook-files` por tiempo con la máquina cargada; solo pasa 11/11 |
| 3 | vitest + lint + typecheck + build | `npx vitest run src/routes/settings.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 24/24 (3 nuevos: sin el campo se conserva lo guardado, sin duplicados y en orden fijo, `broker`/desconocida/no lista → 400) | 1 / 0.5 — mismo patrón que `setupLevels` |
| 4 | build + prueba local | `npx eslint` (journal, useDisplaySettings) · `npm run build` | ✅ build · ✅ visual (tarea 6) | Lint limpio, build OK. La tabla y las tarjetas dibujan sus celdas desde una sola lista de columnas, así una columna oculta desaparece de las dos. Prueba visual local no hecha: un backend local tiene el pipe apagado y no envía P&L, así que se comprueba en la validación en producción (tarea 6) | 2.5 / 1.5 |
| 5 | build + prueba local | `npx eslint src/features/settings` · `npm run build` | ✅ build · ✅ visual (tarea 6) | Lint limpio, build OK. Nuevo `JournalSettings` (`Section` / `Row` / `Toggle` compartidos), sección Journal tras Chart, guardado con el autoguardado de display existente; dos columnas en escritorio (orden por columnas como la maqueta), una en móvil. Prueba visual pasa a la tarea 6 | 1.5 / 0.75 |
| 6 | manual (validación del usuario) | push de `master`: backend solo (`b5f9ff2`, deploy verde), luego frontend (`7a26336`, deploy verde) | ✅ | El usuario validó Week y Month P&L en Journal › Accounts y las columnas de Settings › Journal en producción | 1 / 0.25 |
| 7 | manual | cierre y archivo | ✅ | — | 0.25 / 0.25 |

**Total**: Est 10.25 SP · Real 5 SP. Calibración: ampliar un store que ya tiene la forma (068) cuesta la mitad de lo estimado; la diferencia está en las tareas de backend.

Desviación acordada: `hiddenAccountColumns` sin `NOT NULL`, como `hiddenBrokers` (tarea 1).
