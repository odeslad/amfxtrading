# 068 — Day P&L desde las 23:00 · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | prisma generate + migrate diff + build del backend | ✅ | 0.25 SP | 0.25 SP |
| 2 | vitest + lint/typecheck/test/build | ✅ | 2.5 SP | 1.25 SP |
$&
$&
$&
| 6 | manual | ✅ | 0.25 SP | 0.25 SP |

## Tarea 1 — [db] account_day_starts
- `prisma generate` ✅ · `migrate diff` del esquema en git al nuevo da exactamente el SQL de la migración ✅ · build del backend ✅. Sin aplicar aún a ninguna base de datos.

## Tarea 2 — [backend] dayPnl
- 13 tests nuevos ✅: 23:00 de Madrid en invierno, verano, días de cambio de hora y año nuevo; día del despliegue, cambio de jornada, reinicio, primera lectura tardía, equity no válido, inserción y carga fallidas, ingresos y retiradas, brokers por separado.
- lint ✅ · typecheck ✅ · 289 tests ✅ · build ✅. Una ejecución anterior se paró con "Channel closed" de vitest (cierre de procesos, ningún test fallido); la repetición pasó.
- Sin probar con un pipe ni una base de datos reales: validación en producción.

## Tarea 3 — [frontend] Accounts
- eslint ✅ · build ✅. Sin probar en pantalla: validación en producción.

## Tarea 4 — [infra] despliegue y validación en producción
- Backend desplegado solo (`3133405`), después el frontend (`16be6cb`); los dos pipelines en verde, todos los brokers vivos reconectados.
- A las 23:00 de Madrid (2026-12-01 22:00 UTC) se guardó el inicio de los 9 brokers vivos; FTMO y solidary isa están apagados a propósito y no tienen.
- demo comprobado contra la base de datos: equity de inicio 8136.81 (con +19.91 flotante de posiciones que venían de antes), una operación cerrada hoy −18.54, Profit +85.98 → Day P&L +47.53 = equity 8184.34 − 8136.81. El usuario aceptó la cifra desde las 23:00 frente a Profit + cerradas (67.44).
- Que la cifra aguante un reinicio del backend se comprueba con el despliegue de la tarea 5.

## Tarea 5 — [backend] quitar closedToday
- `store/closed-today.ts` y sus tests eliminados; `closedToday` sale del mensaje WS `account` (el frontend ya no lo leía). Desaparece la transición del día del despliegue: un broker sin inicio para la jornada toma su primera lectura del pipe, como uno que estaba apagado a las 23:00.
- lint ✅ · typecheck ✅ · 282 tests ✅ · build ✅.
- Despliegue en verde. Tras el reinicio no se tomó ningún inicio de nuevo: se cargaron los 9 guardados, así que la cifra conservó su valor.

## Tarea 6 — [specs] cierre
- Build del backend ✅ · build del frontend ✅. Total: estimado 4.25 SP, real 2.75 SP. Calibración: la lógica de backend con buenos tests unitarios lleva cerca de la mitad de lo estimado.
- Cambio acordado: las operaciones de balance se comparan por su suma en 48 h, no por su hora (tarea 2).
- solidary y solidary III no tienen inicio: sus cuentas envían equity 0, así que no tienen Day P&L hasta que tengan dinero. FTMO y solidary isa están apagados; tomarán su inicio con la primera lectura al conectarse.
