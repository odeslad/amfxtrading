# 093 — Desk por estrategia (frontend)

> Estado: **cerrada**
> Épica: [Estrategias](../../../../epics/strategies/es/concept.md), specs candidatas 2 + 3 (unidas: la watchlist ya filtra en el navegador, así que no queda trabajo de backend)

## Contexto
La spec 092 guardó en el servidor las estrategias, sus ajustes y variantes, y pasó el engine a ellas. Las pantallas siguen con la forma antigua: la watchlist guarda From, Target y pares en el dispositivo, y Engine › Settings edita todo por cuenta. Idea guía: **la watchlist es el backtest del engine**: las dos leen la misma variante y los mismos ajustes de estrategia.

## Capas afectadas
- frontend

## Historias de usuario
- Como trader, quiero elegir una estrategia y una variante y ver en la watchlist y sus Stats exactamente lo que el engine operaría con ellas.
- Como trader, quiero crear y editar variantes (nombre, pares por broker, From, Target) y los ajustes de la estrategia (pausa, filtro de spread) en un solo sitio.
- Como trader, quiero que cada cuenta del engine elija su variante y conserve solo on/off, riesgo y ahorro de spread.

## Criterios de aceptación
- CA 1. CUANDO se abre Watchlist o Engine ENTONCES se muestra un selector de estrategia (hoy solo Day trading) y su leyenda (medias, señal, stop, fin de día).
- CA 2. CUANDO se elige una variante en Watchlist o sus Stats ENTONCES la lista y los resultados usan sus pares, From y Target, y se saltan las señales dentro de la pausa de la estrategia, como el engine; la elección se recuerda en el dispositivo.
- CA 3. CUANDO se abre el editor de variantes ENTONCES puedo crear, renombrar, cambiar (pares por broker, From, Target) y borrar variantes; borrar una que opera una cuenta se rechaza nombrando la cuenta.
- CA 4. Los ajustes de la estrategia (pausa, filtro de spread) se editan una vez para la estrategia, con una nota de que el filtro de spread solo aplica al engine.
- CA 5. CUANDO Engine › Settings muestra una cuenta ENTONCES tiene on/off, variante, riesgo y ahorro de spread; From, Target, pares, pausa y filtro de spread ya no son por cuenta.
- CA 6. Se quitan los filtros de dispositivo de la watchlist (From, Target, pares); el filtro de broker queda como filtro de vista.
- CA 7. Los cambios hechos en otro dispositivo llegan al momento (WS `strategies`).
- CA 8. El móvil funciona como hoy (listas, paneles, tarjetas).

## Fuera de alcance
- La estrategia Swing; cambiar las reglas del engine o de la lista.
