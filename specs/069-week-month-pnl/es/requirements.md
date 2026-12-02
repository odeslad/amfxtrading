# 069 — Week y Month P&L, y columnas de Accounts

> Estado: **borrador**

## Contexto
Diario › Accounts muestra un Day P&L por cuenta medido desde el equity al empezar la jornada, a las 23:00 de España ([spec 068](../../../archive/2026-12/068-day-pnl-from-2300/es/requirements.md)). El trader quiere también el resultado de la semana y del mes en curso, medido igual. Con dos cifras más la tabla se llena, así que las columnas de Accounts pasan a configurarse en Settings.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como trader, quiero un Week P&L y un Month P&L por cuenta, para ver cómo va la semana y el mes sin sumar días.
- Como trader, quiero elegir qué columnas muestra Accounts, para que la tabla solo tenga lo que uso.

## Criterios de aceptación
- AC 1. La semana empieza con la jornada del lunes (domingo a las 23:00 de España) y el mes con la jornada de su día 1 (23:00 del último día del mes anterior).
- AC 2. Week P&L = equity actual − equity al empezar la semana − ingresos + retiradas desde entonces; Month P&L igual con el inicio del mes. Las dos se actualizan en el mismo momento que el Day P&L.
- AC 3. El inicio de una semana o un mes es el inicio guardado de su primera jornada (spec 068). SI la cuenta no tenía datos en vivo entonces ENTONCES es el primer inicio guardado después dentro de esa semana o ese mes.
- AC 4. SI la semana o el mes en curso empezaron antes de que la spec 068 guardara ningún inicio ENTONCES su inicio es el equity de la foto diaria de la cuenta (`balances`) del día anterior, para que la cifra aparezca ya. Puede diferir un poco de un inicio exacto a las 23:00 solo esta semana y este mes.
- AC 5. SI no hay ningún inicio para el periodo ENTONCES la cifra muestra "—".
- AC 6. SI el pipe de un broker no está vivo ENTONCES Week y Month P&L muestran "—", como el Day P&L.
- AC 7. Accounts muestra Week P&L y Month P&L en la tabla de escritorio y en las tarjetas del móvil, con el color del Day P&L, y se pueden ordenar en la tabla.
- AC 8. Settings › Display tiene una lista de columnas de Accounts donde cada columna se enciende o se apaga; al menos una queda encendida. La elección se guarda en el servidor y es la misma en todos los dispositivos.
- AC 9. SI una columna está apagada ENTONCES se oculta en la tabla de escritorio y su campo se oculta en las tarjetas del móvil.
- AC 10. Por defecto todas las columnas están encendidas, así que nada cambia hasta que el trader apague alguna.

## Fuera de alcance
- Historial o gráfico de semanas y meses pasados.
- Orden y ancho de las columnas.
- Columnas de las demás pestañas del Diario.
- Cualquier cambio en el EA.
