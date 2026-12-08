# 091 — Temporalidad semanal (W1) · Tareas

Cada tarea es un commit convencional. Orden de despliegue: backend → EA → frontend.

- [x] 1. [backend] Aceptar W1 donde está D1: watcher, cierre de vela, alertas de cruce, notificaciones, mapa de temporalidades, sincronización de velas (objetivo por defecto 1 000), split layouts · **Verificar:** lint + typecheck + test (casos W1 nuevos) · **Est:** 1,5 SP
- [ ] 2. [ea] Estado 3.18: `w1_*` en el tick y archivos de velas W1; Órdenes 2.26: sincronización W1 · **Verificar:** compilación del pipeline + el usuario recarga los terminales; aparece `candles_<SYM>_W1.json` en `bridge/` · **Est:** 1 SP
- [ ] 3. [frontend] W1 en todos los selectores de temporalidad, vela W1 en curso, espaciado y líneas de año del gráfico, fila W1 de sincronización · **Verificar:** lint + build + vitest · **Est:** 2 SP
- [ ] 4. [infra] Push (backend, luego EA, luego frontend) y **validar en producción**: gráfico W1 con histórico y vela en curso en su sitio; sincronizar W1 en Settings › Data; W1 en plantillas de medias, alertas, notificaciones y split layouts · **Verificar:** manual (validación del usuario) · **Est:** 0,75 SP
- [ ] 5. [specs] Anotar Est vs Real, cerrar y archivar · **Verificar:** manual · **Est:** 0,1 SP

**Estimación total**: 5,35 SP
