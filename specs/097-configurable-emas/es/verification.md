# 097 — EMAs configurables y recálculo de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma format`, `prisma generate`, `npm run build`; `prisma migrate diff --from-url <producción por el túnel> --to-schema-datamodel` | ✅ | El diff contra producción son exactamente los dos `ALTER TABLE` de la migración. `prisma format` también realineó espacios en otros modelos, sin cambio de significado (`git diff -w` solo muestra las 8 líneas nuevas). El diff vacío tras el despliegue se comprueba en la tarea 6. | 0,5 | 0,25 |
