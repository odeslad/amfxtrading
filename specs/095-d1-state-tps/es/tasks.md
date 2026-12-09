# 095 — Estado D1 y un TP por caso · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: db + backend (tareas 1–4, un push) → frontend.

- [ ] 1. [db] Añadir los cuatro TP a `strategy_settings`, `direction` y `d1State` a `watchlist_day_signals`, `tpCase` a `engine_entries` (solo añade; el `target` de la variante se queda de momento) · **Verificar:** `prisma generate` + build del backend + migración ensayada en producción dentro de `BEGIN … ROLLBACK` · **Est:** 0,5 SP
- [ ] 2. [backend] `d1-state.ts` (`d1StateOf`, `caseOf`, `tpOf`); la reproducción del día marca el estado D1 de cada señal; filas, detalle de señales, días guardados y Stats llevan `direction` / `d1State`; relleno único de los días guardados · **Verificar:** lint + typecheck + test (los cuatro estados, desconocido con pocas velas, los cuatro casos, sentido del relleno según la tendencia H1) · **Est:** 2,5 SP
- [ ] 3. [backend] Ajustes de la estrategia con los cuatro TP; el engine pone el TP del caso de la señal y lo registra; el cuerpo de la variante ignora `target`; Engine Stats devuelve `direction` / `d1State` de la señal de cada operación · **Verificar:** lint + typecheck + test (TP del engine por caso, lectura de ajustes) · **Est:** 1,5 SP
- [ ] 4. [db] Borrar `strategy_variants.target` · **Verificar:** `prisma generate` + build del backend · **Est:** 0,25 SP
- [ ] 5. [frontend] `tpCase.ts`; Watchlist, Stats, detalle de señales y Engine Stats con el TP de cada caso; columna D1 y chip en móvil; `StrategySettingsPanel` con confirmación (engranaje junto al selector de estrategia); panel de variantes sin Target ni ajustes de la estrategia · **Verificar:** lint + build + vitest (`caseOf` / `tpOf`, Stats por caso) · **Est:** 3 SP
- [ ] 6. [infra] Push del backend (tareas 1–4) solo: migraciones aplicadas, `prisma migrate diff` vacío, recuento del relleno en el log, engine funcionando; luego el frontend. **Validar en producción**: las filas de la Watchlist muestran el estado D1; poner un TP (confirmado) cambia los resultados de ese caso en la Watchlist y Stats; el panel de variantes no tiene Target; Engine › Settings y el log del engine muestran el caso en una entrada nueva · **Verificar:** manual (validación del usuario) · **Est:** 0,5 SP
- [ ] 7. [specs] Est vs Real en `verification.md` (ambos idiomas); cerrar y archivar en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 8,5 SP
