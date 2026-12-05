# 076 — Watchlist: estadísticas del Day R · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: db + backend (el relleno corre al arrancar) → frontend.

- [x] 1. [db] Migración y modelos Prisma `WatchlistDay`, `WatchlistDaySignal`, `WatchlistStatsConfig` · **Verificar:** `prisma generate` + `npm run build`; `prisma migrate diff` contra producción muestra solo estas tablas · **Est:** 1 SP
- [x] 2. [backend] `watchlist-store.ts`: `storeDay`, `fillMissingDays` al arrancar y al cierre del día (se salta con `FEATURE_WS_BROADCAST=false`) · **Verificar:** vitest (las señales guardadas son las de `getWatchlistOfDay`, un día sin señales queda marcado como guardado, los días que faltan salen del más antiguo al más nuevo) + prueba con datos reales de un día pasado por el túnel: el Day R guardado es el de la lista · **Est:** 3 SP
- [x] 3. [backend] `GET /watchlist/stats` y `GET`/`PUT /watchlist/stats-configs` · **Verificar:** tests de rutas (400 con un rango malo, solo las configuraciones del usuario, PUT sustituye la lista) + lint + typecheck + build · **Est:** 2 SP
- [x] 4. [frontend] `statsMath.ts` + `useWatchlistStats` + `useStatsConfigs` · **Verificar:** tests de `statsMath` (From, Target, por día, por par, resumen, días sin datos) + `npm run build` · **Est:** 2 SP
- [x] 5. [frontend] Pestaña Stats: filtros y configuraciones, resumen, gráficos Por día / Por par, hoja inferior en móvil, como en la maqueta · **Verificar:** `npm run build` + eslint + prueba local contra el backend en el puerto 3001 · **Est:** 4 SP
- [ ] 6. [infra] Push del backend primero (mirar el relleno en el log de pm2), luego el frontend cuando el usuario lo pida; **validar en producción**: Watchlist › Stats, últimos 30 días, Darwinex, From 23:00, Target Off — la barra de un día es el Total de ese día en la lista; cambiar Target y From y ver cambiar las barras; Por par ordenado; guardar, renombrar y borrar una configuración; vista móvil · **Verificar:** manual (validación del usuario) · **Est:** 1 SP
- [ ] 7. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 13.25 SP
