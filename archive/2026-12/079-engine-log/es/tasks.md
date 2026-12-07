# 079 — Log del engine · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Las tareas de capas distintas nunca comparten commit. Orden de despliegue: backend (con la migración) → frontend.

- [x] 1. [db] Modelo `engine_events` y migración escrita a mano · **Verificar:** `prisma generate` + build + `prisma migrate diff` contra producción solo muestra la tabla nueva · **Est:** 0,5 SP
- [x] 2. [backend] `engine-events.ts` (guardar, listar, podar, oyente), el `log()` del engine y la ruta de ajustes guardan eventos, `GET /engine/events`, WS `engine_event` · **Verificar:** vitest (guardar + oyente, listar con broker/before/limit, podar, validación de la ruta) + lint + typecheck + build · **Est:** 2 SP
- [x] 3. [frontend] `useEngineEvents` + `EngineLog` bajo los ajustes del engine, como en la maqueta · **Verificar:** lint + build + vitest de la mezcla de eventos + prueba local contra el backend en el puerto 3001 · **Est:** 2 SP
- [x] 4. [infra] Push de `master` (primero el deploy del backend, luego el frontend) y **validar en producción**: Desk › Engine muestra una línea `settings` tras un cambio; el lunes las acciones del engine aparecen en vivo; el filtro de cuenta y Load older funcionan; tarjetas en el móvil · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [x] 5. [specs] Anotar Est vs Real en `verification.md` (los dos idiomas), cerrar la spec y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 5 SP
