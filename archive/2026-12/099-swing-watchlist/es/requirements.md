# 099 — Estrategia Swing y su watchlist

> Estado: **cerrada**
> Épica: [strategies](../../../../epics/strategies/es/concept.md), fase 3, spec candidata 4

## Contexto
El desk tiene una estrategia, day trading (specs 092–098). La épica añade una segunda, Swing, en D1 y H1. Sus reglas:
- Solo opera a favor del estado D1: compras en alcista o alcista fuerte, ventas en bajista o bajista fuerte.
- Entra al cierre de la vela de H1 en la que la EMA rápida cruza la lenta a favor de esa tendencia.
- El stop es el de day trading, en H1.
- Tiene dos TP, fuerte y normal.
- Un cierre de H1 al otro lado de la EMA lenta cierra la operación, una vez la operación lleva 2 mínimos diarios crecientes desde la entrada.
- Una operación por par; sigue abierta entre días, sin pausa ni From.

Esta spec construye su backtest: las operaciones swing de cada par, reproducidas con las velas guardadas, al día y recalculadas cuando cambian sus ajustes. El histórico de H1 llega de 3 a 10 meses atrás según el broker.

## Capas afectadas
- db · backend

## Historias de usuario
- Como operador, quiero las reglas de swing reproducidas en todos los pares, para juzgar la estrategia antes de que el motor la opere.
- Como operador, quiero sus ajustes (EMAs de D1 y H1, dos TP, filtro de spread) y sus variantes (nombre y pares), como en day trading.
- Como operador, quiero cada operación swing con su entrada, stop, salida y resultado, y las Stats contando cada una el día en que se cerró.

## Criterios de aceptación
- CA 1. CUANDO arranca el backend ENTONCES existe una estrategia Swing con ajustes por defecto EMA D1 50/200, EMA H1 20/50, los dos TP en Off y spread 2× / 10 min, y una variante por defecto con todos los cruces.
- CA 2. CUANDO cierra una vela de H1 con la EMA rápida cruzando la lenta en el sentido que permite el estado D1 (estado D1 del último día cerrado) Y el par no tiene una operación swing abierta ENTONCES se abre una operación a ese cierre, con el stop en el extremo junto al valle de la EMA rápida (pico en ventas) antes del cruce y el TP de su caso D1 (fuerte o normal).
- CA 3. CUANDO el estado D1 no permite el sentido del cruce (contratendencia, o sin estado D1) ENTONCES no se abre operación.
- CA 4. CUANDO el precio de una operación abierta llega a su stop ENTONCES se cierra en -1R; CUANDO llega a su TP (no Off) ENTONCES se cierra en el TP.
- CA 5. CUANDO una vela de H1 cierra al otro lado de la EMA lenta (por debajo en una compra, por encima en una venta) Y la operación lleva al menos 2 mínimos diarios crecientes desde su día de entrada (máximos diarios decrecientes en una venta) ENTONCES la operación se cierra a ese cierre; antes, ese cierre no la cierra.
- CA 6. CUANDO llega un cruce con el par con una operación abierta ENTONCES se ignora.
- CA 7. CUANDO se cierra una operación swing ENTONCES se guarda con par, broker, sentido, caso D1, hora y precio de entrada, stop, hora, precio y motivo de salida (stop, TP, EMA), R y MFE; una operación abierta se muestra en vivo con su R actual.
- CA 8. CUANDO cambian las EMAs o los TP de swing ENTONCES las operaciones swing guardadas se recalculan con el histórico de H1, como en la spec 097. A diferencia de day trading, un TP decide cuándo acaba una operación y, por tanto, qué cruces posteriores se ignoran. El filtro de spread no necesita recálculo.
- CA 9. CUANDO se pide a la API las operaciones swing de un rango ENTONCES devuelve las cerradas en él, de todos los brokers, para las Stats; y las abiertas con su estado en vivo.
- CA 10. CUANDO el desk lista las estrategias ENTONCES Swing aún no aparece (el frontend llega en la spec siguiente); su API responde en sus propias rutas.

## Fuera de alcance
- Frontend (spec siguiente: Swing en el desk).
- El motor operando Swing (la spec de después).
- Zonas de control y entradas en su rotura o retroceso (exploradas y aparcadas en la épica).
