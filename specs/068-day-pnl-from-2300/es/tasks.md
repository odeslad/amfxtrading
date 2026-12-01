# 068 — Day P&L desde las 23:00 · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Orden de despliegue: backend (con db) → frontend → limpieza del backend.

- [ ] 1. [db] Tabla `account_day_starts`: modelo y migración aditiva · **Verificar:** prisma generate + `migrate diff` + build del backend · **Est:** 0.25 SP
- [ ] 2. [backend] Jornada, almacén del equity inicial, instantes de las operaciones y `dayPnl` en el mensaje `account`, junto a `closedToday`; documentos al día · **Verificar:** vitest (verano/invierno y días de cambio, cambio de jornada, reinicio, primera lectura tardía, equity no válido, inserción fallida, ingresos con offset del broker, día del despliegue) + lint/typecheck/test/build · **Est:** 2.5 SP
- [ ] 3. [frontend] Accounts muestra el `dayPnl` del mensaje · **Verificar:** eslint + build · **Est:** 0.25 SP
- [ ] 4. [infra] Subir (primero solo el backend; el frontend cuando el usuario lo pida) y **validar en producción**: antes de las 23:00 la cifra antigua; después, empieza cerca de cero, se mueve con Equity, una posición que viene de antes cuenta solo su cambio, también tras cerrarla; un reinicio del backend conserva la cifra · **Verificar:** manual (validación del usuario) + inicios guardados de todos los brokers vivos · **Est:** 0.5 SP
- [ ] 5. [backend] Quitar `closedToday`, su almacén y la transición del día del despliegue, una vez validado; documentos al día · **Verificar:** vitest + lint/typecheck/test/build + despliegue correcto · **Est:** 0.5 SP
- [ ] 6. [specs] Anotar Est vs Real en `verification.md` (dos idiomas), marcar la spec cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 4.25 SP
