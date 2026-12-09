# 095 — Estado D1 y un TP por caso

> Estado: **cerrada**
> Épica: [Estrategias](../../../../epics/strategies/es/concept.md), fase 2, specs candidatas 1 + 3 (el TP se aplica en el navegador, así que backend y panel salen juntos; las EMA configurables y el recálculo son la spec 096)

## Contexto
Hoy cada señal de Day trading se cierra en el Target de la variante (o por su stop, la siguiente señal o las 22:45 si está en Off). El usuario quiere que el TP sea de la estrategia y dependa de la tendencia diaria: una señal a favor o en contra de la tendencia D1, en tendencia normal o fuerte, lleva uno de cuatro TP. La variante se queda solo con nombre, franja de trabajo (From) y pares. Los ajustes de la estrategia tienen su propio panel, aparte de las variantes.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como operador, quiero que cada señal sepa el estado D1 de su par, para ver si va a favor o en contra de la tendencia diaria.
- Como operador, quiero cuatro TP en los ajustes de la estrategia, para que la watchlist y el engine cierren cada operación según su caso.
- Como operador, quiero los ajustes de la estrategia en su propio panel, con confirmación antes de guardar, para no cambiar por error todas las cuentas y el backtest.

## Criterios de aceptación
- CA 1. CUANDO se detecta una señal ENTONCES lleva el estado D1 de su par según el último día cerrado: cierre por encima de las EMA 50 y 200 = alcista fuerte; solo por encima de la 50 = alcista; por debajo de la 50 (aunque esté por encima de la 200) = bajista; por debajo de las dos = bajista fuerte. Con menos velas D1 de las que pide la EMA lenta, el estado es desconocido.
- CA 2. CUANDO se lee el caso de una señal ENTONCES es **a favor, fuerte** (compra en alcista fuerte, venta en bajista fuerte), **a favor, normal** (compra en alcista, venta en bajista), **en contra, normal** (compra en bajista, venta en alcista) o **en contra, fuerte** (compra en bajista fuerte, venta en alcista fuerte). Un estado desconocido lleva el TP **a favor, normal**.
- CA 3. CUANDO se leen los ajustes de la estrategia ENTONCES tienen cuatro TP (Off, 1, 1,5, 2, 2,5, 3 R…, las opciones de target de la watchlist), uno por caso, todos en Off al principio (el comportamiento de hoy).
- CA 4. CUANDO la watchlist, sus Stats, el detalle de señales y el engine calculan un resultado o ponen un TP ENTONCES usan el TP del caso de la señal; el engine registra el caso con la entrada.
- CA 5. CUANDO se lee o se guarda una variante ENTONCES ya no tiene Target.
- CA 6. CUANDO se leen los días guardados de la watchlist ENTONCES cada señal lleva su estado D1 (rellenado para los días guardados antes de esta spec).
- CA 7. CUANDO la watchlist muestra un par ENTONCES su fila muestra el estado D1 de ese par (alcista fuerte, alcista, bajista, bajista fuerte, o — si es desconocido).
- CA 8. CUANDO el usuario abre los ajustes de la estrategia ENTONCES se abren en su propio panel desde un botón junto al selector de estrategia (pausa, filtro de spread, los cuatro TP; EMA D1 mostradas como 50 / 200); el panel de variantes se queda solo con nombre, From y pares.
- CA 9. CUANDO se cambia un ajuste de la estrategia ENTONCES una confirmación dice su efecto (todas las cuentas del engine y el backtest) antes de guardar; cancelar conserva el valor anterior.

## Fuera de alcance
- EMA configurables (D1, H1, M5) y reconstruir la watchlist al cambiarlas: spec 096.
- La estrategia Swing.
