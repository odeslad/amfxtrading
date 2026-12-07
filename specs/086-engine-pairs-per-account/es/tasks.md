# 086 — Pares del engine por cuenta · Tareas

Cada tarea es un commit convencional. Orden de despliegue: BD + backend (un push) → frontend.

- [x] 1. [db] Añadir `pairsOff` a `engine_account_settings` · **Verificar:** `prisma generate` + `prisma migrate diff` contra producción muestra solo la columna nueva + simulacro en una transacción deshecha · **Est:** 0,25 SP
- [x] 2. [backend] `pairsOff` en los ajustes, validación, texto del log y el salto "Pair off" · **Verificar:** vitest (validación, salto, entrada que se cierra igual) + lint + typecheck + build · **Est:** 1 SP
- [x] 3. [frontend] Fila Pairs con fichas, All / None, y la columna Pairs · **Verificar:** lint + build + vitest · **Est:** 1,5 SP
- [ ] 4. [infra] Subir BD + backend, luego frontend, y **validar en producción**: apagar un par en DEMO, ver "14 of 21 on" y la columna, y su siguiente señal registrada como "Pair off" · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [ ] 5. [specs] Registrar Est vs Real, cerrar y archivar · **Verificar:** manual · **Est:** 0,1 SP

**Estimación total**: 3,1 SP
