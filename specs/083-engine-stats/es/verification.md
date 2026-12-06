# 083 — Stats del engine · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [backend] `GET /engine/stats` | vitest + lint + typecheck + build | `npx vitest run` (394 pasan) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pasa | `engine/engine-stats.ts`: entradas del engine del rango (día de la señal en el reloj de las velas) con ticket, unidas a su fila de `trades` por broker y ticket (solo están las cerradas); R = resultado de la entrada sobre el riesgo de la señal; dinero = beneficio + swap + comisión; `r`/`mfeR` de la lista para la misma señal; `days` como en los stats de la watchlist. Consulta validada como `/watchlist/stats`. 4 tests nuevos. | 2 SP | 0,75 SP |
