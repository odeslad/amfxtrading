# 069 — Week y Month P&L, y columnas de Accounts · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build | `npx prisma generate` · `npm run build` | ✅ | Cliente generado, tsc limpio. Columna `TEXT[] DEFAULT ARRAY[]::TEXT[]` como `hiddenBrokers` (las listas de Prisma no generan NOT NULL, así `migrate diff` sale vacío) | 0.5 / 0.25 — copiado el patrón de la spec 024 |
| 2 | vitest + lint + typecheck + build | `npx vitest run` (day-pnl, trading-day) · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` | ✅ | 21 tests de los dos archivos (3 nuevos de límites de semana y mes, con verano y cambio de año; 5 nuevos: inicio guardado del lunes, foto de la víspera, inicio tardío con inicios anteriores, operaciones por periodo, sin día vivo) | 3.5 / 1.5 — el store del día ya tenía la forma. `npm test` completo: 289/290, el fallo fue `notebook-files` por tiempo con la máquina cargada; solo pasa 11/11 |
| 3 | vitest + lint + typecheck + build | `npx vitest run src/routes/settings.test.ts` · `npm run lint` · `tsc` (src + tests) · `npm run build` | ✅ | 24/24 (3 nuevos: sin el campo se conserva lo guardado, sin duplicados y en orden fijo, `broker`/desconocida/no lista → 400) | 1 / 0.5 — mismo patrón que `setupLevels` |
