# 080 — Reglas ajustables del engine · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1. [db] Cinco columnas en `engine_settings` | generate + build + diff contra producción | `npx prisma generate` · `npm run build` · `npm run typecheck` · `prisma migrate diff --from-schema-datasource` (producción por el túnel) | ✅ pasa | El diff es exactamente la migración `20261206180000_engine_tunable_rules`: `riskPct` 0,5, `pauseFrom` 1365, `pauseTo` 120, `spreadRatio` 2, `spreadWindow` 10. Columnas en camelCase como el resto de la tabla. | 0,5 SP | 0,25 SP |
| 2. [backend] Las reglas usan los ajustes | vitest + lint + typecheck + build | `npx vitest run` (387 pasan; `pipe-reader` se pasó de tiempo una vez con carga y pasó solo) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pasa | `engine-rules.ts`: listas de valores, `inOpeningHours(crossAt, pauseFrom, pauseTo)`, `spreadTooWide(spread, average, ratio)` (0 = Off), `clockText`. `engine.ts`: spread guardado 30 min y media en la ventana elegida, lotes con `riskPct`, texto del salto con las horas elegidas. La ruta valida los cinco campos contra las listas; un campo que falta toma su valor por defecto, así la pantalla anterior a esta spec sigue guardando hasta que salga el frontend. `settingsText` añade riesgo, pausa y spread. 7 tests nuevos. | 2 SP | 1 SP |
| 3. [frontend] Reglas ajustables en pantalla | lint + build | `npm run lint` · `npm run build` | ✅ pasa | `engineOptions.ts` (listas como las valida el backend); Risk per 1R, No new trades (desde/hasta) y Spread filter (límite/ventana, ventana desactivada con Off) como `Select` guardados al momento; el cuadro fijo se queda solo con el cierre de las 22:45. Se prueba en producción (tarea 4): el backend local no tiene DEMO y las columnas necesitaban antes el despliegue del backend. | 1 SP | 0,5 SP |

## Cierre

- Tarea 4 — validación en producción: ✅ validada por el usuario el 2026-12-07 (ese día el engine operó DEMO: 36 operaciones). Est 0,25 SP · Real 0,25 SP.
- Tarea 5 — cierre y archivo: ✅. Est 0,25 SP · Real 0,25 SP.

**Total**: Est 4 SP · Real 2,25 SP. Calibración: la implementación llevó en torno al 50 % de lo estimado; la validación esperó a tener datos de mercado en vivo.
