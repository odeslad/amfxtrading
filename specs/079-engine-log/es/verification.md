# 079 — Log del engine · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] `engine_events` | generate + build + diff contra producción | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (producción por el túnel) | ✅ pasa | El diff solo muestra `engine_events` y sus dos índices (`at desc`, `broker, at desc`). Migración `20261206160000_engine_events`. | 0,5 SP | 0,25 SP |
