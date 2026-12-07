# 084 — Quitar las configs de los stats de la watchlist · Tareas

Cada tarea es un commit convencional. Orden de despliegue: frontend → backend (con la migración).

- [x] 1. [frontend] Quitar la barra de configs de Watchlist › Stats · **Verificar:** lint + build + vitest · **Est:** 0,5 SP
- [x] 2. [backend] Quitar las rutas y el código de stats-configs · **Verificar:** vitest + lint + typecheck + build · **Est:** 0,25 SP
- [x] 3. [db] Borrar `watchlist_stats_configs` · **Verificar:** `prisma generate` + build + `prisma migrate diff` contra producción solo muestra el borrado · **Est:** 0,25 SP
- [x] 4. [infra] Push (frontend, luego backend) y **validar en producción**: Watchlist › Stats sin barra Config y con sus filtros funcionando · **Verificar:** manual (validación del usuario) · **Est:** 0,1 SP
- [x] 5. [specs] Anotar Est vs Real, cerrar y archivar en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,1 SP

**Estimación total**: 1,2 SP
