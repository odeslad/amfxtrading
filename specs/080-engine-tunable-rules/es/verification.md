# 080 — Reglas ajustables del engine · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] Cinco columnas en `engine_settings` | generate + build + diff contra producción | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (producción por el túnel) | ✅ pasa | El diff es exactamente la migración `20261206180000_engine_tunable_rules`: `riskPct` 0,5, `pauseFrom` 1365, `pauseTo` 120, `spreadRatio` 2, `spreadWindow` 10. Columnas en camelCase como el resto de la tabla. | 0,5 SP | 0,25 SP |
