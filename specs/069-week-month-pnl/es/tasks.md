# 069 — Week y Month P&L, y columnas de Accounts · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: db + backend (push solo) → frontend.

- [x] 1. [db] Añadir `settings_display.hiddenAccountColumns text[] NOT NULL DEFAULT '{}'` (schema + migración a mano) · **Verificar:** `prisma generate` + `npm run build` · **Est:** 0.5 SP
- [x] 2. [backend] `tradingWeekAt` / `tradingMonthAt` en `trading-day.ts`; inicios de semana y mes en `store/day-pnl.ts` (inicios de jornada guardados, foto de `balances` para la semana y el mes en curso, suma de operaciones propia); `update`/`peek` devuelven `{ day, week, month }`; el mensaje WS `account` gana `weekPnl` y `monthPnl` · **Verificar:** vitest (límites de periodo, foto, operaciones) + lint + typecheck + build · **Est:** 3.5 SP
- [x] 3. [backend] `routes/settings.ts` lee y guarda `display.hiddenAccountColumns`, validando claves conocidas sin `broker` (400 si no) · **Verificar:** vitest + build · **Est:** 1 SP
- [x] 4. [frontend] Lista compartida `features/journal/accountColumns.ts`; la tabla de Accounts y `AccountCard` muestran Week y Month P&L tras Day P&L y ocultan las columnas/campos apagados (la fila de resumen se queda siempre) · **Verificar:** `npm run build` + prueba local contra la maqueta · **Est:** 2.5 SP
- [x] 5. [frontend] Sección Settings › Journal "Accounts columns": un `Toggle` por columna, Broker encendida y deshabilitada, autoguardado · **Verificar:** `npm run build` + prueba local (escritorio y móvil) · **Est:** 1.5 SP
- [ ] 6. [infra] Push de `master` (backend solo primero; frontend cuando lo pida el usuario) y **validar en producción**: Journal › Accounts muestra Week y Month P&L por cuenta (demo: comparar con la cifra del día y el historial), "—" en cuentas desconectadas; apagar una columna en Settings › Journal la oculta en la tabla y en las tarjetas, también en otro dispositivo · **Verificar:** manual (validación del usuario) · **Est:** 1 SP
- [ ] 7. [specs] Registrar Est vs Actual en `verification.md` (ambos idiomas), cerrar la spec y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 10.25 SP
