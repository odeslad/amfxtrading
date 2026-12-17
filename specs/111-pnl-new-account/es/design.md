# 111 — P&L de día, semana y mes al conectar una cuenta nueva · Diseño

## Enfoque
Los inicios de jornada guardados (`account_day_starts`) ganan el número de cuenta, y el almacén del P&L trabaja por broker **y** número. Un inicio, un inicio de periodo y un saldo diario de respaldo solo se leen para el número del que informa el terminal, así que otra cuenta con el mismo nombre de broker es invisible para el cálculo. El mensaje `account` del pipe ya lleva `number` (EA de estado, `BuildAccountJson`), así que el EA no cambia.

El depósito inicial es un problema de orden: el backend toma el primer inicio de una cuenta nueva desde el pipe (cada segundo) y lee `history.json`, donde está el depósito inicial, hasta unos segundos después. Por eso el primer inicio que guarda una cuenta queda **abierto 2 minutos**: las operaciones de saldo guardadas en ese tiempo pertenecen al inicio, no al periodo.

## Por capa

### db
Migración escrita a mano sobre `account_day_starts`:
- `number integer NOT NULL DEFAULT 0`.
- Relleno: cada fila toma el `number` de la fila de `balances` del broker con el `day` más reciente que no pase del suyo (la más antigua si no hay ninguna anterior). Una fila de un broker sin saldos diarios se queda en 0.
- La clave única `(broker, day)` pasa a ser `(broker, number, day)`.

`balances` y `balance_operations` no cambian.

### backend
- `store/day-pnl.ts`
  - `update(broker, number, equity)` y `peek(broker, number, equity)`. La entrada de un broker recuerda su número; un número distinto descarta la entrada y la semana y el mes resueltos, y empieza de nuevo desde `load`. Un número que no sea un entero positivo da `{ day: null, week: null, month: null }`.
  - `DayPnlDb`: `load`, `insert`, `firstStart` y `hasStartBefore` reciben el número; `snapshotEquity(broker, number, day)` solo contesta una fila de `balances` con ese número. Nuevo `settle(broker, number, day, operations)`, que reescribe el `operations` de un inicio.
  - Primer inicio de una cuenta: cuando `save` guarda un inicio y la cuenta no tiene ninguno anterior (`hasStartBefore` con ese día), la entrada queda abierta hasta `takenAt` + 2 min. Mientras está abierta, `adopt` y `refreshOperations` copian la suma actual de operaciones en `startOperations` y la guardan con `settle`. Un reinicio dentro de los 2 minutos lo vuelve a ver por `takenAt` y por la falta de un inicio anterior. Pasados los 2 minutos las operaciones cuentan como hoy (specs 068 y 069). Una semana o un mes leídos mientras se asentaba el inicio se descartan y se vuelven a leer, y un asiento que falla se reintenta en la siguiente lectura.
  - Semana y mes no necesitan regla propia: sin inicio ni saldo diario de ese número antes del periodo, se resuelven con el primer inicio de la cuenta, cuyo `operations` es el valor ya asentado.
  - La suma de operaciones sigue siendo por broker. Solo se usa como diferencia entre dos instantes, así que las operaciones de una cuenta anterior con el mismo nombre se anulan.
- `index.ts`: `dayPnlNow` pasa `account.number` desde el pipe y desde `account.json`.
- El mensaje WS `account` no cambia.

### Datos de producción
- El relleno da al inicio de hoy de FTMO el número 1420832358; su `operations` ya se corrigió a mano el 17-dic-2026 (100 000). Sin ninguna otra fila ni saldo diario de ese número, la semana y el mes parten de él (AC 8).
- Un broker que siempre ha informado de un único número sigue casando con sus filas (AC 7). Antes del despliegue una consulta lista los brokers con más de un `number` en `balances`; cada uno se revisa con el usuario.

## Flujo de datos
Pipe del EA `account { equity, number }` → `dayPnl.update(broker, number, equity)` → WS `account { dayPnl, weekPnl, monthPnl }` → Accounts. `history.json` → `syncBalanceOperations` → `dayPnl.refreshOperations` (asienta un primer inicio abierto).

## Alternativas consideradas
- **Reconocer el depósito inicial por su comentario** ("Initial account balance"): sencillo, pero el texto lo pone el broker y cambia de uno a otro; un broker con otra redacción falla sin avisar.
- **Añadir el número de cuenta a `balance_operations` e ignorar la primera operación de cada cuenta**: exacto, pero `history.json` no dice de qué cuenta es cada entrada, así que exige cambiar el EA y rellenar la tabla.

## Riesgos
- Un ingreso o una retirada hechos en los 2 primeros minutos tras conectar una cuenta por primera vez se toman como parte de su inicio y no aparecen en el P&L de ese día.
- A un broker cuyos saldos diarios mezclan dos números antes del despliegue se le asignan los inicios antiguos por día, de modo que los inicios de cada cuenta van a su número. FTMO es el caso conocido; cualquier otro lo encuentra la consulta anterior.
- Un terminal que informe del número 0 (sin sesión iniciada) muestra "—" hasta que informe de un número real.
- El contrato EA ↔ backend no cambia.
