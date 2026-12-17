# 111 — P&L de día, semana y mes al conectar una cuenta nueva

> Status: **draft**

## Contexto
Diario › Accounts muestra un P&L de día, semana y mes por cuenta, medido desde la equity al empezar cada periodo menos los ingresos y retiradas hechos desde entonces ([spec 068](../../../archive/2026-12/068-day-pnl-from-2300/es/requirements.md), [spec 069](../../../archive/2026-12/069-week-month-pnl/es/requirements.md)). El backend identifica una cuenta solo por el nombre de su broker, así que no se entera de que bajo el mismo nombre se ha conectado otra cuenta, y cuenta el depósito inicial de una cuenta nueva como dinero ingresado durante el periodo.

El 17-dic-2026 el terminal de FTMO pasó de la cuenta 431069480 (80k, equity 71 999,49) a la cuenta 1420832358 (100k). Sin haber operado, Accounts mostraba Day −100 000,00 y Week y Month +28 000,51: el día restaba el depósito inicial de 100 000, y la semana y el mes partían de la última equity guardada de la cuenta antigua.

## Capas afectadas
- db · backend

## Historias de usuario
- Como trader, quiero que el P&L de día, semana y mes de una cuenta recién conectada empiece en 0, para que las cifras enseñen solo lo que he ganado o perdido en esa cuenta.

## Criterios de aceptación
- AC 1. El backend reconoce una cuenta por el nombre de su broker y su número de cuenta.
- AC 2. CUANDO una cuenta se conecta por primera vez, o un nombre de broker empieza a informar de otro número de cuenta, ENTONCES su P&L de día, semana y mes empieza en 0 en ese momento.
- AC 3. El P&L de semana y de mes de una cuenta nunca usa un inicio ni un saldo diario que pertenezca a otro número de cuenta.
- AC 4. El depósito inicial de una cuenta nunca se cuenta como ingreso del periodo, lo lea el backend antes o después de tomar el inicio de la jornada.
- AC 5. Un ingreso o una retirada hechos después de conectar la cuenta siguen contando como hasta ahora (specs 068 y 069).
- AC 6. CUANDO un nombre de broker vuelve a un número de cuenta del que ya informó ENTONCES las cifras continúan desde los inicios guardados de esa cuenta.
- AC 7. Una cuenta cuyo número no cambia conserva sus cifras actuales tras el despliegue.
- AC 8. Tras el despliegue, la cuenta de FTMO conectada el 17-dic-2026 muestra un P&L de semana y de mes igual a su resultado desde que se conectó.

## Fuera de alcance
- Separar las operaciones, los saldos diarios o las estadísticas de dos cuentas que comparten nombre de broker.
- Cualquier cambio en Accounts, Settings o el resto del frontend.
- Cualquier cambio en el EA.
