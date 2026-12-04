# 073 — Watchlist · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Las tareas de capas distintas nunca comparten commit. Orden de deploy: backend → frontend.

- [ ] 1. [backend] `watchlist-rules.ts` (puro): paso de EMA en vivo, tendencia de H1, toque de la zona, M5 en contra / cruce, y repaso de la jornada con velas de M5 + H1 (entrada, señales, salida) · **Verificar:** vitest (jornadas alcista y bajista, precio más allá de la EMA 48, varias señales, cruce de H1, jornada nueva vacía, pocas velas) + `npm run lint` / `typecheck` / `build` · **Est:** 2.5 SP
- [ ] 2. [backend] `watchlist.ts`: reconstruir todos los pares al arrancar y cada par en cada cierre de M5 (escalonado), entrada en vivo con los ticks, instantánea con distancias; `GET /watchlist`; WS `watchlist` cada 1 s cuando cambia; conexión en `index.ts` detrás de `features.alerts` · **Verificar:** vitest (instantánea y emisión) + lint / typecheck / test / build + ejecutar en local contra el túnel de la BD con los flags encendidos y leer `GET /watchlist` · **Est:** 2.5 SP
- [ ] 3. [frontend] `WatchlistPage` (Tabs Watchlist | Schemas), ruta `/watchlist` con redirección de `/schemas`, entrada del menú; `useWatchlist` (REST + WS + resync); `WatchlistTable` (orden, badges, estado vacío, tarjetas en móvil, la fila abre el gráfico en M5) · **Verificar:** `npm run build` + comprobar contra la maqueta en local · **Est:** 2.5 SP
- [ ] 4. [infra] Push de `master` (backend primero y solo; frontend cuando lo pida el usuario) y **validar en producción**: la lista se llena durante el día con los pares y el sentido correctos, las distancias se mueven en vivo, las señales cuentan en los cruces de M5, un par sale cuando cruzan las EMA de H1, la lista está vacía tras las 23:00, la lista sobrevive a un reinicio del backend, la pestaña Schemas funciona como antes, `/schemas` redirige, escritorio y móvil · **Verificar:** manual (validación del usuario) · **Est:** 1 SP
- [ ] 5. [specs] Registrar Est vs Real en `verification.md` (ambos idiomas), cerrar la spec y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 8.75 SP
