# 101 — Medir el bloqueo con noticias · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | La diferencia con producción es exactamente la migración: las cinco columnas que admiten null en `server_samples` y la tabla `pipe_samples` con su clave primaria. | 0,5 | 0,25 |
