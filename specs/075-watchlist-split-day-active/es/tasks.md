# 075 — Watchlist: pantalla dividida, día de la lista y entrada activa · Tareas

Cada tarea es un commit convencional. El proyecto compila tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend → frontend.

- [ ] 1. [backend] Indicador `active` en las filas de hoy y `GET /watchlist?day` que reconstruye la lista de un día pasado (test de ruta del parser del día, tests unitarios de `active`) · **Verificación:** vitest + `npm run build` + lint + typecheck + un día pasado por el túnel (pares y Day R cuadran con el detalle de la 074) · **Est:** 2 SP
- [ ] 2. [frontend] Selector de día, lista de un día pasado (solo REST), detalle abierto en el día de la lista, pantalla dividida en escritorio con scrolls separados, punto parpadeante de entrada activa · **Verificación:** `npm run build` + lint · **Est:** 3 SP
- [ ] 3. [infra] Push de `master` (backend primero, luego frontend) y **validación en producción**: abrir un detalle (división 2/3 · 1/3, dos scrolls), cerrarlo; elegir el 03/12 en la lista (valores del cierre, sin live, sin punto), abrir un detalle desde ahí (03/12); From/Target/Total en un día pasado; el punto en un par justo tras una señal (lunes); móvil con un scroll · **Verificación:** manual (validación del usuario) · **Est:** 0.5 SP
- [ ] 4. [specs] Registrar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/2026-12/` · **Verificación:** manual · **Est:** 0.25 SP

**Estimación total**: 5.75 SP
