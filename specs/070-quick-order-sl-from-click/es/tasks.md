# 070 — Órdenes rápidas: stop loss desde el clic del gráfico · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend (push solo) → frontend.

- [x] 1. [backend] `parseQuickOrders` ya no exige stop loss en pips con Risk % ni con TP en R · **Verificar:** vitest + lint + typecheck + build · **Est:** 0.5 SP
- [x] 2. [frontend] `lib/quickOrders.ts`: `slFromClick`, `buildQuickOrder` con `slPrice` (entrada a mercado, comprobación del lado, TP en R desde el clic), `quickOrdersError` según el modo · **Verificar:** vitest (si la lib tiene tests) + `npm run build` · **Est:** 1.5 SP
- [ ] 3. [frontend] Menú del gráfico en modo SL del clic (una opción rápida según el lado, sin Quick at, pista con pips) conectado en `ChartPage`/`ChartSlot`; Settings › Quick orders deshabilita el SL en pips con su nota · **Verificar:** `npm run build` + prueba local contra la maqueta · **Est:** 2 SP
- [ ] 4. [infra] Push de `master` (backend solo primero; frontend cuando lo pida el usuario) y **validar en producción**: con un preset en Risk %, clic derecho bajo el precio ofrece solo Quick buy con ese SL, encima solo Quick sell, dentro del spread ninguna; la confirmación muestra el SL y los lotes por broker; Settings muestra el SL en pips deshabilitado con su nota; con un preset de lotes fijos todo funciona como antes · **Verificar:** manual (validación del usuario) · **Est:** 0.75 SP
- [ ] 5. [specs] Registrar Est vs Actual en `verification.md` (ambos idiomas), cerrar la spec y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 5 SP
