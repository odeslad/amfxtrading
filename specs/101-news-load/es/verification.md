# 101 — Medir el bloqueo con noticias · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | La diferencia con producción es exactamente la migración: las cinco columnas que admiten null en `server_samples` y la tabla `pipe_samples` con su clave primaria. | 0,5 | 0,25 |
| 2 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 5 tests nuevos (447 en total): mensajes del pipe contados por tipo con el hueco más largo; los contadores vuelven a cero cada minuto y el hueco se arrastra entre minutos; un broker callado todo el minuto informa de su silencio (61 s); descartes y cortes WS contados y vueltos a cero; un cliente que descarta escribe como mucho una línea por minuto. `pipe-reader` alimenta el contador en cada línea leída; las líneas de descarte, corte, conexión y desconexión WS llevan la hora ISO. | 1,5 | 0,5 |
