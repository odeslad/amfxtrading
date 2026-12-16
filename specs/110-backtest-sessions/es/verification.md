# 110 — Sesiones guardadas de Backtest · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | prisma generate + migrate diff + build | `npx prisma generate`, `npx prisma migrate diff` (esquema anterior → esquema nuevo), `npm run build` | ✅ | Cliente generado y build OK. La migración `20261216100000_backtest_sessions` es el SQL que Prisma imprime para el cambio del esquema (tabla, índice por `userId`, único `userId` + `name`, clave foránea), así que la diferencia entre ambos es vacía. Aún no aplicada a ninguna base de datos: se ejecuta con el despliegue del backend (tarea 3). | 0.5 | 0.25 |
