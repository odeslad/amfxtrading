# 083 — Stats del engine · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend → frontend.

- [x] 1. [backend] `getEngineStats` y `GET /engine/stats` · **Verificar:** vitest (R desde la entrada y el riesgo de la señal, dinero, R de la lista unido, rango y broker, abiertas fuera, validación) + lint + typecheck + build · **Est:** 2 SP
- [ ] 2. [frontend] Pestaña Engine › Stats como en la maqueta · **Verificar:** lint + build + vitest de las cifras · **Est:** 2 SP
- [ ] 3. [infra] Push de `master` (backend primero, luego frontend) y **validar en producción** cuando el engine haya operado: las cifras cuadran con las operaciones del engine en el diario; la fila List cuadra con los stats de la watchlist para los mismos días · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [ ] 4. [specs] Anotar Est vs Real en `verification.md` (los dos idiomas), cerrar la spec y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 4,5 SP
