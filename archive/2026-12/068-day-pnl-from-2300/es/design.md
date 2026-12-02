# 068 — Day P&L desde las 23:00 · Diseño

## Enfoque
El backend guarda el equity de cada cuenta una vez por jornada y calcula él mismo el Day P&L con cada mensaje de cuenta:

`dayPnl = equity − equityInicial − Σ(operaciones de balance desde el inicio)`

Descartado: revalorar cada posición abierta a su precio de las 23:00 (necesita precios, swaps y conversiones por posición); leer el inicio de `balances` (sus filas siguen el día UTC y se sobrescriben cada minuto).

## Base de datos
Tabla nueva `account_day_starts`: `broker`, `day` (DATE, el día de Madrid en el que acaba la jornada), `equity`, `takenAt`, `operations`; único `(broker, day)`. Migración aditiva.

## Backend
- `services/trading-day.ts`: inicio de la jornada actual (últimas 23:00 de Europe/Madrid, con `Intl`, sin dependencia) y su `day`.
- `store/day-pnl.ts`, una entrada por broker:
  - Al arrancar lee la fila del día; mientras carga, el valor es `null`.
  - Con el primer mensaje de cuenta del pipe de una jornada nueva toma el equity al momento y lo inserta sin sobrescribir; si la inserción falla, se registra y se reintenta.
  - Ignora los mensajes sin un equity válido (no finito o ≤ 0).
  - La suma de operaciones de balance se recalcula al arrancar, con un inicio nuevo y al guardar un historial con cambios.
- **Operaciones de balance**: se comparan por su suma, no por su hora, porque las horas del EA son la hora del broker y su offset se desvía sin cotizaciones. El inicio guarda la suma de las operaciones de las 48 h anteriores; lo que esa suma cambie después son los ingresos y retiradas del día. (Cambio acordado en la tarea 2: la primera versión convertía las horas.)
- **Contrato (WS `account`)**: gana `dayPnl: number | null` (`null` sin pipe vivo). `closedToday` sigue hasta publicar el frontend nuevo y después se quita. El contrato EA ↔ backend no cambia.
- **Día del despliegue (AC 8)**: un broker sin ningún inicio guardado espera a las 23:00 siguientes y mientras envía el cálculo actual. Esta transición y `store/closed-today.ts` se quitan al final.

## Frontend
`Accounts.tsx` muestra el `dayPnl` del mensaje en lugar de calcularlo. Nada más cambia.

## Maqueta
No hace falta: ninguna pantalla, panel ni estado cambia de aspecto; solo la cifra.

## Archivos
`prisma/schema.prisma` y migración · `services/trading-day.ts` · `store/day-pnl.ts` · tests · `index.ts` · `ws/ws.ts` · `features/journal/Accounts.tsx` · `backend/docs/architecture.md` · `.claude/CLAUDE.md`.

## Riesgos
- Un terminal que ha perdido su broker a las 23:00 pero sigue enviando su último equity fija ese equity como inicio.
- Un swap cobrado alrededor de las 23:00 cae a un lado u otro según el segundo en que lo cobre el broker.
- Un ingreso se ve como ganancia durante los segundos que tarda en llegar su operación.
- En el cálculo antiguo, operaciones cerradas en la última parte del día anterior del broker podían entrar en hoy por la zona horaria de arriba; desaparece con él.
