# 107 — Filtro de distancia entre medias de Swing

> Status: **closed**
> Epic: [strategies](../../../epics/strategies/concept.md)
> Parent: [106-swing-stop-placement](../../../archive/2026-12/106-swing-stop-placement/es/requirements.md)

## Contexto
Una operación swing se abre cuando la media rápida H1 cruza la lenta en la dirección que permite el estado D1, por pequeño que sea el cruce. Con las medias planas y enredadas se cruzan por fracciones de pip y cada cruce abre una operación: la compra de USDJPY del 26-nov-2026 salió de un cruce de medio pip tras una separación máxima de 1,6 pips. Un replay de solo lectura de los 219 pares el 2026-12-13 (stop en EMA, TP 3R, 4 647 operaciones) agrupó las operaciones por la **distancia entre medias**: la mayor distancia entre las dos medias H1 desde el cruce anterior hasta el cruce de entrada. Menos de 1 pip: 752 operaciones, −263R, 83 % por stop. 20 pips o más: 785 operaciones, −256R. Entre 2 y 8 pips la R media es positiva. Esta spec deja al operador acotar esa distancia desde los ajustes de la estrategia.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como operador, quiero una distancia mínima entre medias para una entrada swing, para que los cruces de medias planas y enredadas no abran operación.
- Como operador, quiero una distancia máxima, para que un cruce tras un movimiento fuerte contra la tendencia no abra operación.
- Como operador, quiero que las operaciones swing se recalculen al cambiar cualquiera de las dos, para que la watchlist y Stats muestren la estrategia con el filtro.

## Criterios de aceptación
- AC 1. CUANDO se abre el panel de ajustes de Swing ENTONCES muestra una sección **EMA gap** con dos campos en pips, **Min** y **Max**; un campo vacío significa sin límite, y los dos empiezan vacíos. Un valor es un número mayor que 0.
- AC 2. CUANDO los dos están vacíos ENTONCES todas las operaciones swing son las mismas que antes de esta spec.
- AC 3. La distancia entre medias de una señal es la mayor distancia entre la media rápida y la lenta H1, medida en el lado contrario a la operación (la rápida por debajo de la lenta en una compra, por encima en una venta), sobre las velas desde el cruce anterior hasta la anterior al cruce de entrada, en pips (0,01 en un par con JPY, 0,0001 en el resto).
- AC 4. CUANDO Min tiene valor y la distancia de una señal queda por debajo ENTONCES la señal no abre operación. CUANDO Max tiene valor y la distancia queda por encima ENTONCES la señal no abre operación. Una señal descartada deja el par libre para su siguiente cruce.
- AC 5. CUANDO el operador cambia Min o Max, o vacía uno, y confirma ENTONCES el ajuste se guarda y todas las operaciones swing se recalculan, con el mismo avance y la misma recarga que el resto de ajustes de swing. Un Max menor que Min se rechaza, y también un valor de 0 o menos: el límite se quita vaciando el campo.
- AC 6. CUANDO el desk muestra la leyenda de reglas de Swing ENTONCES nombra los límites en uso, y nada sobre la distancia cuando los dos están vacíos.
- AC 7. CUANDO está elegida Day trading ENTONCES su panel de ajustes no tiene sección EMA gap y sus señales no cambian.

## Fuera de alcance
- Un umbral sobre la profundidad del valle o sobre la pendiente de las medias.
- La distancia en ATR o en otra unidad que no sean pips.
- Mostrar la distancia entre medias de cada operación en las tablas o en el detalle.
- Ignorar las velas de fin de semana cuando el servidor calcula las medias.
- El engine operando Swing (spec 103).
