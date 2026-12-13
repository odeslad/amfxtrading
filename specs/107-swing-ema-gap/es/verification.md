# 107 — Filtro de distancia entre medias de Swing · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | Generate y build limpios. El diff contra producción (túnel de solo lectura) es exactamente la migración: `strategy_settings."emaGapMin"` y `"emaGapMax"`, double, anulables, sin valor por defecto. | 0.25 | 0.25 |
