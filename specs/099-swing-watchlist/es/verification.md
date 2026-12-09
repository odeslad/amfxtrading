# 099 — Estrategia Swing y su watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | El diff contra producción es exactamente la migración: `swing_trades` y sus dos índices. | 0,5 | 0,25 |
| 2 | vitest + build | `npm run lint`, `typecheck`, `build`, `npx vitest run` | ✅ | 8 tests nuevos en `swing-rules.test.ts`, todos en verde (429 en total): compra con D1 alcista y su stop bajo el retroceso; nada en contra del estado D1 ni sin él; la venta simétrica; el stop se mira antes que el TP (-1R); TP del caso D1; salida por EMA solo tras dos mínimos diarios crecientes (se mantiene con mínimos planos, se cierra con mínimos que suben); un segundo cruce se ignora con una abierta (los datos del test tienen dos cruces al alza, comprobado); `improvingDays` cuenta días no seguidos. | 3 | 1,25 |
