# 085 — Marca del engine: gestionada o soltada · Tareas

Cada tarea es un commit convencional. Orden de despliegue: backend → frontend.

- [x] 1. [backend] `isEngineManaged`, sincronizar antes del envío, `engineManaged` en `positions` por WS y en `GET /positions/live` · **Verificar:** vitest (test nuevo de `isEngineManaged`) + lint + typecheck + build · **Est:** 1 SP
- [ ] 2. [frontend] Estado `released` de `EngineMark` y su uso en Positions y Orders (tablas y tarjetas) · **Verificar:** lint + build + vitest · **Est:** 1 SP
- [ ] 3. [infra] Subir backend, luego frontend, y **validar en producción**: una posición del engine sale con engranaje azul; tras cambiar su SL a mano pasa a gris · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [ ] 4. [specs] Registrar Est vs Real, cerrar y archivar · **Verificar:** manual · **Est:** 0,1 SP

**Estimación total**: 2,35 SP
