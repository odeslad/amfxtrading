# 084 — Quitar las configs de stats de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `npm run lint` · `npm run build` · `npx vitest run` | ✅ lint limpio, build OK, 20 tests pasan | 0,5 | 0,25 |
| 2 | lint + typecheck + build + vitest | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ todo limpio, 390 tests pasan (quitados 4 de configs) | 0,25 | 0,25 |
| 3 | prisma generate + build + migrate diff contra producción + simulacro | `prisma generate` · `npm run build` · `npm test` · `prisma migrate diff --from-schema-datasource` · migración dentro de BEGIN/ROLLBACK en producción | ✅ el diff solo muestra el borrado de `watchlist_stats_configs` (con su FK); simulacro DROP TABLE OK, la tabla tenía 0 filas; 390 tests pasan | 0,25 | 0,25 |
| 4 | manual (validación del usuario) | push `cd7cd32` (frontend), luego `52753b1` (backend + migración); se sirve `index-BxxKaIWZ.js`; tabla borrada; `/health` arriba | ✅ el usuario confirma: sin barra de Config, filtros y gráficas funcionan | 0,1 | 0,1 |
| 5 | manual | cerrar y archivar | ✅ | 0,1 | 0,1 |

**Total**: Est 1,2 SP · Real 0,95 SP. Una eliminación pura queda algo por debajo de lo estimado.
