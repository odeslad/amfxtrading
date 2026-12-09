# 099 — Estrategia Swing y su watchlist · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Orden de despliegue: solo backend (db con él).

- [x] 1. [db] Tabla `swing_trades` y su migración · **Verificar:** `prisma generate` + build + `migrate diff` contra producción muestra solo la tabla nueva · **Est:** 0,5 SP
- [ ] 2. [backend] `replaySwing`: entrada en el cruce de H1 que permite el estado D1, stop, TP por caso D1, stop antes que TP, salida por EMA tras 2 mínimos diarios crecientes, MFE, cruces ignorados con una abierta · **Verificar:** vitest (cada regla, compras y ventas) + build · **Est:** 3 SP
- [ ] 3. [backend] Swing en el catálogo (sin listar), `ensureSwing` (ajustes con los valores de swing, variante por defecto), ruta de ajustes separada por estrategia · **Verificar:** vitest (ruta: un cambio de swing nunca toca la watchlist de day trading; validación) + build · **Est:** 1,5 SP
- [ ] 4. [backend] Store de swing: `rebuildPair` en cada cierre de H1, `recomputeSwing` al cambiar EMAs/TP y al arrancar si la clave no coincide, gana el más nuevo · **Verificar:** vitest + build + reproducción local de solo lectura de todos los pares contra producción por el túnel (anotando nº de operaciones y tiempo) · **Est:** 2,5 SP
- [ ] 5. [backend] `/swing/trades` y `/swing/open` con el R en vivo · **Verificar:** vitest (ruta) + build · **Est:** 1 SP
- [ ] 6. [infra] Push de `master` (despliegue del backend solo) y validar en producción: el primer arranque llena `swing_trades`; el usuario compara con el gráfico algunas operaciones de `/swing/trades` (Claude se las muestra en una tabla) · **Verificar:** manual (validación del usuario) · **Est:** 0,5 SP
- [ ] 7. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 9,25 SP
