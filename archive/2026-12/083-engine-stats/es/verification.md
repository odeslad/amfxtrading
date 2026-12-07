# 083 — Stats del engine · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [backend] `GET /engine/stats` | vitest + lint + typecheck + build | `npx vitest run` (394 pasan) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pasa | `engine/engine-stats.ts`: entradas del engine del rango (día de la señal en el reloj de las velas) con ticket, unidas a su fila de `trades` por broker y ticket (solo están las cerradas); R = resultado de la entrada sobre el riesgo de la señal; dinero = beneficio + swap + comisión; `r`/`mfeR` de la lista para la misma señal; `days` como en los stats de la watchlist. Consulta validada como `/watchlist/stats`. 4 tests nuevos. | 2 SP | 0,75 SP |
| 2. [frontend] Engine › Stats | lint + build + vitest | `npm run lint` · `npm run build` · `npx vitest run` (20 pasan, 3 nuevos) | ✅ pasa | Pestañas de `EnginePage` Settings · Stats (`?tab=stats`); `stats/engineStatsMath.ts` (cifras del engine y de la lista, R de la lista con el Target de cada cuenta, dinero por cuenta, R por par); `EngineStatsTiles` (cada cifra con List y diferencia); `EngineStats` (rango, cuenta, By day / By pair, panel de filtros en móvil, estado vacío). `DayRChart` gana marcas opcionales de la lista; los stats de la watchlist no cambian. El dinero se muestra por cuenta (las operaciones no traen moneda). Se prueba en producción (tarea 3). | 2 SP | 1,25 SP |

## Cierre

- Tarea 3 — validación en producción: ✅ validada por el usuario el 2026-12-07 (ese día el engine operó DEMO: 36 operaciones). Est 0,25 SP · Real 0,25 SP.
- Tarea 4 — cierre y archivo: ✅. Est 0,25 SP · Real 0,25 SP.

**Total**: Est 4,5 SP · Real 2,5 SP. Calibración: la implementación llevó en torno al 50 % de lo estimado; la validación esperó a tener datos de mercado en vivo.
