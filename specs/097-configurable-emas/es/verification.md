# 097 — EMAs configurables y recálculo de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma format`, `prisma generate`, `npm run build`; `prisma migrate diff --from-url <producción por el túnel> --to-schema-datamodel` | ✅ | El diff contra producción son exactamente los dos `ALTER TABLE` de la migración. `prisma format` también realineó espacios en otros modelos, sin cambio de significado (`git diff -w` solo muestra las 8 líneas nuevas). El diff vacío tras el despliegue se comprueba en la tarea 6. | 0,5 | 0,25 |
| 2 | vitest + build | `npm run lint`, `typecheck`, `build`, `npx vitest run` | ✅ | Pasan los 415 tests. Nuevos: `periods.test.ts` (clave, comparación, calentamiento, leyenda); una reproducción con los periodos por defecto es igual que sin ellos, y otros periodos de H1/M5 cambian las EMAs; el estado D1 sigue los periodos que recibe. Los periodos por defecto conservan el calentamiento antiguo (300 velas, 600 días), así que los resultados no cambian hasta que cambie un periodo. | 3 | 1,5 |
