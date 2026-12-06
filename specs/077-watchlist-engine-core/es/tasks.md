# 077 — Engine de la watchlist: núcleo · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: db + backend (engine apagado por defecto) → frontend → encender con DEMO.

- [x] 1. [db] Migración y modelos Prisma `EngineSettings`, `EngineEntry` · **Verificar:** `prisma generate` + build; `prisma migrate diff` contra producción solo muestra estas tablas · **Est:** 1 SP
- [ ] 2. [backend] Sacar `sendCommand` (cola por broker, resultado que se puede esperar) de `routes/commands.ts`; la ruta conserva su comportamiento · **Verificar:** tests actuales de comandos + tests nuevos de `sendCommand` (resultado, timeout, cancelado) + lint + typecheck + build · **Est:** 2 SP
- [ ] 3. [backend] `engine-rules.ts` (orden de entrada, precio del Target, validez de la límite, cambio a mano) · **Verificar:** vitest de cada regla, compra y venta · **Est:** 1,5 SP
- [ ] 4. [backend] `engine.ts`: gancho `onPairSignals`, señal nueva → cerrar/cancelar + orden con lotes, magic, SL, TP; ticks (cancelar límite), posiciones (llenado, desaparece, a mano), cambio de día, apagado, reinicio, rechazos; líneas `[ENGINE]` en el log · **Verificar:** vitest con un `sendCommand` falso (cada CA 1–12) + lint + typecheck + build · **Est:** 5 SP
- [ ] 5. [backend] `GET` / `PUT /engine/settings` · **Verificar:** tests de rutas (validación 400, fila guardada) + build · **Est:** 1 SP
- [ ] 6. [frontend] Sección Engine en el menú y su pestaña Settings, como en la maqueta · **Verificar:** `npm run build` + eslint + prueba local contra el backend en el puerto 3001 (engine apagado) · **Est:** 3 SP
- [ ] 7. [frontend] Icono de engranaje y filtro Source en el diario, Positions y Orders · **Verificar:** `npm run build` + eslint + prueba local con una operación con el magic del engine · **Est:** 2 SP
- [ ] 8. [infra] Push del backend, luego el frontend; **validar en producción con DEMO**: encender; en la siguiente señal de un par de DEMO se abre una orden (mercado o límite) con el SL de la señal, el TP si hay Target y riesgo del 0,5%; la siguiente señal del par la cierra y abre la nueva; una límite se cancela al tocar el stop; un cambio de SL a mano deja la operación en paz; a las 23:00 se cierra todo; al apagar no entra nada nuevo; un reinicio del backend sigue gestionando lo abierto; las operaciones del engine llevan la icono de engranaje y el filtro Source funciona · **Verificar:** manual (validación del usuario) · **Est:** 1 SP
- [ ] 9. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 16,75 SP
