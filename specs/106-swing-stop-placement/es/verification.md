# 106 — Colocación del stop de Swing y MAE · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | Generate y build limpios. El diff contra producción es exactamente la migración: `strategy_settings."stopPlacement"` (texto, por defecto `candle`) y `swing_trades."maeR"` (double, por defecto 0). Las columnas conservan el camelCase de sus tablas en vez del snake_case que el diseño escribió al principio. Desviación respecto al texto de la tarea: el diff es contra producción por un túnel de solo lectura, como en la spec 099, porque un diff desde la carpeta de migraciones necesita una base de datos sombra. | 0.25 | 0.25 |
