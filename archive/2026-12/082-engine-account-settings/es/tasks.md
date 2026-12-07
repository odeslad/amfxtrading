# 082 — Ajustes del engine por cuenta · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend (con la migración) → frontend justo después.

- [x] 1. [db] `engine_account_settings` y la migración que copia los ajustes de hoy a sus cuentas y aligera `engine_settings` · **Verificar:** `prisma generate` + build + `prisma migrate diff` contra producción solo muestra estos cambios · **Est:** 0,5 SP
- [x] 2. [backend] Ajustes por cuenta en el engine, `GET`/`PUT /engine/settings` y `PUT /engine/settings/:broker`, líneas de log por cuenta · **Verificar:** vitest (general apagado, cuenta apagada, valores por cuenta, rutas) + lint + typecheck + build · **Est:** 2 SP
- [x] 3. [frontend] Interruptor general, lista de cuentas y ajustes de la elegida, como en la maqueta · **Verificar:** lint + build · **Est:** 1,5 SP
- [x] 4. [infra] Push de `master` (backend y justo después frontend) y **validar en producción**: DEMO conserva los ajustes de hoy y está encendida; FTMO apagada; cambiar una cuenta y verla guardada y en el log; con el general apagado no opera ninguna · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [x] 5. [specs] Anotar Est vs Real en `verification.md` (los dos idiomas), cerrar la spec y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 4,5 SP
