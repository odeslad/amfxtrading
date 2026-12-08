# 094 — Una lista de pares por variante · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: db + backend (tareas 1–3, un push) → frontend.

- [ ] 1. [db] Añadir `strategy_variants.pairs` y llenarla desde `pairs_off` (CA 3); `pairs_off` se queda de momento · **Verificar:** `prisma generate` + migración ensayada en producción dentro de `BEGIN … ROLLBACK` (variante demo → 6 pares, darwinex → 21) · **Est:** 0,75 SP
- [ ] 2. [backend] `CROSSES` / `crossOf`; API de variantes con `pairs`; compose y descarte del engine según los pares de la variante; quitar `PUT /engine/settings/:broker` · **Verificar:** lint + typecheck + test (compose, descarte del engine con símbolo con sufijo, la API rechaza la lista vacía) · **Est:** 1,5 SP
- [ ] 3. [db] Borrar `strategy_variants.pairs_off` · **Verificar:** `prisma generate` + build del backend · **Est:** 0,25 SP
- [ ] 4. [frontend] Actualizar el artboard 2 de la maqueta; un solo bloque de pares en el panel de variantes; tabla del Engine con brokers visibles y los pares de la variante; watchlist y Stats con `pairs`; texto del lápiz y espacio de los botones · **Verificar:** lint + build + vitest · **Est:** 1,5 SP
- [ ] 5. [infra] Push del backend (tareas 1–3) solo, comprobar `prisma migrate diff` vacío y el log del engine; luego el frontend. **Validar en producción**: Desk › Watchlist con demo muestra solo sus 6 pares en todos los brokers; el panel de variantes tiene un solo bloque de pares; Engine › Settings lista darwinex y demo con la misma lista de pares de su variante; las comprobaciones de la 093 (barra de estrategia, selector de variante, Stats, variante por cuenta en el Engine) · **Verificar:** manual (validación del usuario) · **Est:** 0,5 SP
- [ ] 6. [specs] Est vs Real en `verification.md` (ambos idiomas); cerrar y archivar la 094 y la 093 en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 4,75 SP
