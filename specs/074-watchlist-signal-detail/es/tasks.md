# 074 — Watchlist: detalle de señales · Tareas

Cada tarea es un commit convencional. El proyecto compila tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend → frontend.

- [x] 1. [backend] `replayDay` guarda todas las señales del día (`SignalRecord`: cruce, entrada, stop, hora del stop, MFE y su hora) y acepta un `dayEnd`; la watchlist en vivo no cambia · **Verificación:** vitest (casos nuevos: varias señales, hora del stop, hora del MFE, señal anterior congelada por una nueva, señal abierta) + `npm run build` · **Est:** 1.5 SP
- [x] 2. [backend] `GET /watchlist/detail?broker&symbol&day` (`getSignalDetail`: entrada en la lista, señales con R y pips, marca de abierta, `hasData`; 400 con parámetros malos) · **Verificación:** vitest + `npm run build` + comprobación con velas reales de un día pasado por el túnel · **Est:** 1.5 SP
- [x] 3. [frontend] Botón de detalle en la lista y las tarjetas, panel `SignalDetail` (selectores, cabecera, tabla, tarjetas en móvil, sin señal / sin datos) y `useSignalDetail` con recarga en cada cierre de M5 para hoy · **Verificación:** `npm run build` + comprobación en local contra la maqueta · **Est:** 3 SP
- [ ] 4. [infra] Push de `master` (backend primero, frontend cuando lo pida el usuario) y **validación en producción**: Watchlist › ≡ en un par abre el detalle de hoy; cambiar día, broker y par; un día pasado; un par sin señales; un día de fin de semana (sin datos); "opened" en la señal en marcha; actualización al cerrar M5; cerrar el panel; tarjetas en móvil · **Verificación:** manual (validación del usuario) · **Est:** 0.5 SP
- [ ] 5. [specs] Registrar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/2026-12/` · **Verificación:** manual · **Est:** 0.25 SP

**Estimación total**: 6.75 SP
