# 080 — Reglas ajustables del engine · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend (con la migración) → frontend.

- [x] 1. [db] Cinco columnas nuevas en `engine_settings` con valores por defecto y migración escrita a mano · **Verificar:** `prisma generate` + build + `prisma migrate diff` contra producción solo muestra las columnas nuevas · **Est:** 0,5 SP
- [x] 2. [backend] Las reglas usan los ajustes (riesgo, horas de pausa, límite y ventana de spread), validación de la ruta y el texto `settings` del log · **Verificar:** vitest (horas de apertura con otras pausas, ratio de spread y Off, ventana, lotes con otro riesgo, validación) + lint + typecheck + build · **Est:** 2 SP
- [x] 3. [frontend] Listas de riesgo, horas sin operaciones y filtro de spread; el cuadro fijo se queda solo con el cierre de las 22:45, como en la maqueta · **Verificar:** lint + build · **Est:** 1 SP
- [ ] 4. [infra] Push de `master` (backend primero, luego frontend) y **validar en producción**: cambiar cada lista y verla guardada tras recargar y en el log; el engine sigue los valores nuevos en sus siguientes señales · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [ ] 5. [specs] Anotar Est vs Real en `verification.md` (los dos idiomas), cerrar la spec y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 4 SP
