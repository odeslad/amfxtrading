# 106 — Colocación del stop de Swing y MAE · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar después de cada tarea. Las tareas de capas distintas nunca comparten commit. Orden de despliegue: backend (con su migración) primero y solo; frontend cuando su pipeline haya terminado.

- [x] 1. [db] Añadir `strategy_settings.stopPlacement` (por defecto `candle`) y `swing_trades.maeR` (por defecto 0) al esquema, con la migración escrita a mano · **Verificar:** `prisma generate` + `prisma migrate diff` entre las migraciones y el esquema sale vacío · **Est:** 0.25 SP
- [x] 2. [backend] Colocación del stop: `stopPlacement` por el store de ajustes y la validación del `PUT`, `stopValley` separado de `signalStop`, la colocación EMA en las reglas de swing, la colocación en `swingKey`, el recálculo al cambiar y la línea de la leyenda · **Verificar:** vitest (reglas de swing, reglas de watchlist sin cambios, ruta de estrategias) + lint + typecheck + build · **Est:** 1.5 SP
- [x] 3. [backend] MAE: seguirlo por vela en las reglas de swing, guardarlo y servirlo en `/swing/trades`, `/swing/open` y `swing_open` · **Verificar:** vitest (reglas de swing, store de swing, rutas) + lint + typecheck + build · **Est:** 0.75 SP
- [x] 4. [frontend] La sección Stop en el panel de ajustes de Swing (Segmented, hint, confirmación), como en la maqueta · **Verificar:** `npm run build` + lint · **Est:** 0.5 SP
- [ ] 5. [frontend] La columna MAE, el campo de la tarjeta y la fila del detalle, como en la maqueta · **Verificar:** `npm run build` + lint + vitest (`swingFormat`) · **Est:** 0.5 SP
- [ ] 6. [infra] Push de `master` (deploy del backend primero y solo; el frontend después) y **validar en producción**: el despliegue recalcula las operaciones swing una vez y cada operación muestra su MAE en tablas, tarjetas y detalle; Desk › Watchlist › ajustes de Swing muestra Stop en Candle y las mismas operaciones que antes; cambiarlo a EMA pide confirmación, recalcula con avance, la leyenda nombra la colocación EMA y los stops de las operaciones quedan en el valle de la media en el gráfico de detalle; volver a Candle restaura las operaciones anteriores; Day trading no tiene sección Stop y sus señales conservan sus stops · **Verificar:** manual (validación del usuario) · **Est:** 0.5 SP
- [ ] 7. [specs] Registrar Est vs Actual en `verification.md` (los dos idiomas), marcar la spec cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 4.25 SP
