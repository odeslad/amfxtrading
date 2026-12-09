# 099 — Estrategia Swing y su watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | El diff contra producción es exactamente la migración: `swing_trades` y sus dos índices. | 0,5 | 0,25 |
