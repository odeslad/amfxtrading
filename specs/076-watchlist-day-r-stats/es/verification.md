# 076 — Watchlist: estadísticas del Day R · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] Migración y modelos | generate + build + diff contra producción | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (producción por el túnel) | ✅ pasa | Build y typecheck limpios; el diff contra producción solo muestra las 3 tablas nuevas, sus índices y claves foráneas. `from_hour`/`target` pasan a no nulos con valor por defecto (23, 0 = Off) en vez de nulos; diseño actualizado. | 1 SP | 0.5 SP |
