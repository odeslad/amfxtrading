# 092 — Estrategias y variantes (backend) · Tareas

Cada tarea es un commit convencional; el proyecto compila tras cada una. Despliegue: solo backend.

- [x] 1. [db] `strategy_settings`, `strategy_variants`, `engine_account_settings.variantId` y la migración de datos (se mantienen las columnas antiguas) · **Verificar:** `prisma generate` + migración aplicada en una copia local, filas comprobadas · **Est:** 1 SP
- [x] 2. [backend] Catálogo de estrategias, store, engine con ajustes compuestos y `/engine/settings` compatible · **Verificar:** lint + typecheck + test (composición, reparto compatible, engine sin cambios) · **Est:** 2 SP
- [x] 3. [backend] API `/strategies`, `PUT /engine/accounts/:broker`, WS `strategies` · **Verificar:** lint + typecheck + test (rutas, 409 al borrar en uso) · **Est:** 1,5 SP
- [ ] 4. [db] Borrar las columnas movidas de `engine_account_settings` · **Verificar:** `prisma generate` + build + `prisma migrate diff` vacío · **Est:** 0,25 SP
- [ ] 5. [infra] Push del backend y **validar en producción**: Engine › Settings muestra por cuenta los mismos valores que antes; cambiar From / Target / pares / pausa sigue funcionando; el log del engine sigue operando las señales de DEMO; `GET /strategies` lista Day trading con una variante por cuenta · **Verificar:** manual (validación del usuario) · **Est:** 0,5 SP
- [ ] 6. [specs] Anotar Est vs Real, cerrar y archivar · **Verificar:** manual · **Est:** 0,1 SP

**Estimación total**: 5,35 SP
