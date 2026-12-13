# 100 — Swing en el desk

> Estado: **borrador**
> Épica: [strategies](../../../epics/strategies/es/concept.md), fase 3, spec candidata 5
> Padre: [099-swing-watchlist](../../../archive/2026-12/099-swing-watchlist/es/requirements.md)

## Contexto
La spec 099 construyó el backtest de Swing en el servidor: los trades swing de cada par, actualizados en cada cierre H1 y servidos por `/swing/trades` y `/swing/open`. Swing sigue oculto en el desk (`listed: false`). Esta spec lo muestra: el selector de estrategia llega a Swing, con su watchlist, detalle de trade, Stats y ajustes propios.

Un trade swing dura días, así que su watchlist no tiene día de operativa: muestra los trades abiertos y los cerrados recientemente.

## Capas afectadas
- backend · frontend

## Historias de usuario
- Como operador, quiero elegir Swing en el selector de estrategia del desk, para seguirla como day trading.
- Como operador, quiero los trades swing abiertos con su R en vivo y los cerrados recientes, para ver cómo va la estrategia.
- Como operador, quiero el gráfico H1 de un trade con su entrada, stop, TP y salida, para comprobarlo.
- Como operador, quiero las Stats de Swing con las mismas piezas que day trading, para juzgar la estrategia.
- Como operador, quiero cambiar los ajustes y variantes de swing desde el desk.

## Criterios de aceptación
- AC 1. CUANDO carga el desk ENTONCES el selector de estrategia lista Day trading y Swing; la leyenda de reglas de Swing muestra sus propias EMAs (D1 y H1) y sus dos TPs, no los de day trading.
- AC 2. CUANDO se elige Swing ENTONCES la pestaña Watchlist muestra dos tablas: **Abiertos** (par, broker, lado, caso D1, hora de entrada, precio de entrada, stop, TP, R ahora, MFE, días abierto), con la R y el MFE enviados en vivo por WebSocket como en la watchlist de day trading; y **Cerrados** en los últimos 3 meses, 50 por página (par, broker, lado, caso D1, entrada, hora de salida, motivo stop / TP / EMA, R, MFE), los más recientes primero.
- AC 3. CUANDO se elige Swing ENTONCES las tablas solo tienen los pares de la variante elegida y el filtro de broker; la R total de cada tabla va en la barra de pestañas. No hay selector de día.
- AC 4. CUANDO se pulsa un trade swing ENTONCES un panel de detalle muestra su gráfico H1 alrededor del trade con las EMAs H1 de la estrategia, los niveles de entrada, stop y TP, y la salida si está cerrado.
- AC 5. CUANDO la pestaña Stats está abierta con Swing ENTONCES muestra las mismas fichas y gráficos que day trading (totales, R por día, R por par) sobre los trades swing cerrados, cada uno en el día en que cerró, con los filtros de rango, broker y variante.
- AC 6. CUANDO se abre el panel de ajustes con Swing ENTONCES muestra las EMAs D1 y H1, los TPs fuerte y normal y el filtro de spread; sin pausa, sin EMAs M5, sin TPs a la contra. Guardar recalcula los trades swing (spec 099) y la watchlist se recarga al terminar.
- AC 7. CUANDO se abre el panel de variantes con Swing ENTONCES una variante tiene solo nombre y pares (sin From).
- AC 8. CUANDO se elige Day trading ENTONCES todo funciona como antes.

## Fuera de alcance
- El engine operando Swing (spec 103).
- El fallo del guardado de la watchlist que pierde las señales de un par que sale de la lista antes del cierre (spec 102).
