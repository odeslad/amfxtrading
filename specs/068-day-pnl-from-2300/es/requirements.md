# 068 — Day P&L desde las 23:00

> Estado: **aprobada**

## Contexto
Diario › Accounts muestra un Day P&L por broker: las operaciones cerradas hoy (día del broker) más todo el resultado flotante de las posiciones abiertas (spec 064). Una posición abierta en un día anterior mete en hoy todo su flotante y, al cerrarse, cuenta hoy su resultado completo. El Day P&L debe mostrar solo lo que la cuenta ha ganado o perdido desde las 23:00 (hora de España) de la jornada actual.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como trader, quiero que el Day P&L cuente solo lo ocurrido desde las 23:00, para que las posiciones que vienen de días anteriores no lo descuadren.

## Criterios de aceptación
- AC 1. La jornada empieza a las 23:00 de España (Europe/Madrid, verano e invierno) para todas las cuentas.
- AC 2. CUANDO empieza una jornada ENTONCES el primer equity en vivo de cada cuenta a las 23:00 o después se guarda una vez como equity inicial y no se sobrescribe ese día.
- AC 3. CUANDO llega un mensaje `account` ENTONCES Day P&L = equity actual − equity inicial − ingresos + retiradas desde el inicio, a la vez que el Profit (tabla en escritorio y tarjetas en móvil).
- AC 4. CUANDO una posición de un día anterior sigue abierta o se cierra ENTONCES solo cuenta su cambio desde el inicio, y cerrarla no produce más salto que el precio de cierre y sus costes.
- AC 5. CUANDO el backend se reinicia durante la jornada ENTONCES se conserva el equity inicial.
- AC 6. CUANDO un broker no tiene datos en vivo a las 23:00 ENTONCES su primera lectura posterior es el inicio, y el Day P&L cuenta desde ella.
- AC 7. CUANDO se hace un ingreso o una retirada ENTONCES el Day P&L lo descuenta en cuanto el EA lo comunica (segundos: escribe su historial cuando cambia).
- AC 8. CUANDO el cambio se despliega a media jornada ENTONCES esa jornada conserva el cálculo actual; el nuevo empieza a las 23:00 siguientes.
- AC 9. CUANDO el pipe de un broker no está vivo ENTONCES su fila sigue inactiva y sin Day P&L, como ahora. No se añade ninguna consulta periódica.

## Fuera de alcance
- Histórico o gráfico del P&L de días anteriores.
- Stats y el resto de cifras de Accounts.
- Cualquier cambio en el EA.
