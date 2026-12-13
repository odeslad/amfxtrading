# 106 — Colocación del stop de Swing y MAE

> Status: **closed**
> Epic: [strategies](../../../epics/strategies/concept.md)
> Parent: [099-swing-watchlist](../../../archive/2026-12/099-swing-watchlist/es/requirements.md)

## Contexto
El stop de una operación swing lo fija una sola regla, heredada de day trading y aplicada a las velas H1: se busca el último valle de la media rápida H1 antes del cruce de entrada (pico, en una venta) y el stop va en el mínimo más bajo (máximo más alto) de las cinco velas H1 centradas en él: la vela del valle, las dos anteriores y las dos siguientes, sin pasar de la vela de entrada. El operador quiere elegir dónde va el stop desde los ajustes de la estrategia. Esta spec añade una segunda colocación, en el valor de la propia media rápida en ese valle, y un ajuste para elegir entre las dos. Para juzgar una colocación el operador necesita el MAE de cada operación (cuánto fue el precio en su contra), que swing no calcula hoy: esta spec lo añade.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como operador, quiero elegir dónde se coloca el stop de swing desde los ajustes de Swing, para comparar colocaciones sin cambiar código.
- Como operador, quiero el MAE de cada operación swing junto a su MFE, para ver si un stop más cercano habría saltado.
- Como operador, quiero que las operaciones swing se recalculen al cambiarlo, para que la watchlist y Stats muestren la estrategia con el stop elegido.

## Criterios de aceptación
- AC 1. CUANDO se abre el panel de ajustes de Swing ENTONCES muestra un control **Stop** con dos opciones: **Candle** (el mínimo más bajo, o máximo más alto, de las cinco velas H1 centradas en el valle o pico de la media rápida, la regla de hoy) y **EMA** (el valor de la media rápida H1 en ese valle o pico).
- AC 2. CUANDO el ajuste no se ha cambiado nunca ENTONCES vale **Candle** y todas las operaciones swing son las mismas que antes de esta spec.
- AC 3. CUANDO el operador cambia la opción y confirma ENTONCES el ajuste se guarda y todas las operaciones swing se recalculan con él, con el mismo avance y la misma recarga que un cambio de las medias (specs 099 y 100).
- AC 4. CUANDO la opción es **EMA** ENTONCES el stop de una señal es el valor de la media rápida H1 en su último valle (pico) antes del cruce de entrada, después del cruce anterior; si no hay giro en ese tramo, el valor más bajo (más alto) de la media en él. Una señal cuyo stop no queda más allá del precio de entrada se descarta, como hoy.
- AC 5. CUANDO el desk muestra la leyenda de reglas de Swing ENTONCES nombra la colocación del stop en uso.
- AC 6. CUANDO se muestra una operación swing ENTONCES lleva su **MAE**: lo más lejos que fue el precio contra la entrada antes de alcanzar su MFE, en R, con la definición de day trading (spec 075). Es la última columna de las tablas Open y Closed, un campo de las tarjetas en móvil y una fila del detalle de la operación, después del MFE.
- AC 7. CUANDO se despliega esta spec ENTONCES las operaciones swing se recalculan una vez para que todas tengan su MAE.
- AC 8. CUANDO está elegida Day trading ENTONCES su panel de ajustes no tiene control Stop y sus señales conservan el stop de hoy.

## Fuera de alcance
- El MAE en las Stats de swing.
- Una colocación del stop por variante (comparación lado a lado en Stats).
- Otras colocaciones (margen en pips o ATR, mínimos diarios, la media lenta) y mover el stop después de la entrada.
- El stop de day trading.
- El engine operando Swing (spec 103).
