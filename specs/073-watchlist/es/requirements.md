# 073 — Watchlist: pares listos para trabajar hoy

> Estado: **borrador**

## Contexto
Cada día el trader busca pares en los que el precio ha retrocedido dentro de la tendencia de H1: la EMA 24 y la EMA 48 de H1 van en un sentido, el precio llega a la zona entre ellas y en M5 la EMA 12 y la EMA 24 siguen en contra de la tendencia de H1. Hoy los encuentra revisando los gráficos uno a uno. La watchlist los muestra en una lista, con la distancia del precio a las EMA de H1, lo cerca que están de cruzarse las EMA de M5 y cuántas señales de entrada ha dado cada par en el día. Sustituye a la entrada Schemas del menú: una sección, **Watchlist**, con dos pestañas, Watchlist y Schemas.

## Capas afectadas
- backend (evalúa todos los pares; funciona sin ninguna pantalla abierta)
- frontend (sección y lista nuevas)

## Definiciones
- **Jornada**: la jornada pactada, del rollover de las 23:00 del broker (la línea vertical que el gráfico pinta cada día) al siguiente. Cada jornada empieza vacía.
- **Tendencia de H1**: alcista cuando la EMA 24 de H1 está por encima de la EMA 48 de H1; bajista cuando está por debajo.
- **Zona de H1**: el rango de precio entre la EMA 24 y la EMA 48 de H1.
- **M5 en contra**: con tendencia de H1 alcista, la EMA 12 de M5 por debajo de la EMA 24 de M5; con bajista, por encima.
- **Señal de entrada**: la EMA 12 de M5 cruza la EMA 24 de M5 a favor de la tendencia de H1 (al cierre de una vela de M5).

## Historias de usuario
- Como trader, quiero una lista de los pares que hoy han retrocedido a la zona de H1, para saber cuáles están listos para trabajar.
- Como trader, quiero ver las distancias a las EMA de H1 y entre las EMA de M5, para valorar lo cerca que está cada par de una entrada.
- Como trader, quiero contar las señales de entrada de cada par, para saber cuántas oportunidades ha dado ya hoy.

## Criterios de aceptación
- CA 1. CUANDO, durante la jornada, el precio de un par entra en la zona de H1 con M5 en contra de la tendencia de H1 ENTONCES el par entra en la watchlist con el sentido de esa tendencia (compra si es alcista, venta si es bajista).
- CA 2. CUANDO después el precio pasa más allá de la EMA 48 de H1 ENTONCES el par sigue en la watchlist.
- CA 3. CUANDO hay una señal de entrada en un par de la watchlist ENTONCES el par sigue y su contador de señales sube 1. Después de una señal, el siguiente cruce a favor solo cuenta si el precio ha vuelto a tocar la zona de H1 entre medias (contrastado con el gráfico USDCAD del usuario del 2026-12-03).
- CA 4. CUANDO la EMA 24 y la EMA 48 de H1 de un par de la watchlist se cruzan ENTONCES el par sale de la watchlist.
- CA 5. CUANDO empieza una jornada nueva ENTONCES la watchlist empieza vacía y los contadores a 0.
- CA 6. CUANDO se muestra la watchlist ENTONCES cada fila tiene broker, par, sentido, pips del precio actual a la EMA 24 y a la EMA 48 de H1, pips entre la EMA 12 y la EMA 24 de M5, si M5 está en contra o ya a favor, y el contador de señales; los valores se actualizan mientras la pantalla está abierta.
- CA 7. CUANDO se evalúa la watchlist ENTONCES cubre todos los pares activos de todos los brokers, siempre con EMA (sin configuración en esta spec).
- CA 8. CUANDO abro el menú ENTONCES Schemas pasa a ser **Watchlist**, una sección con dos pestañas: Watchlist (la lista) y Schemas (el libro de esquemas de hoy, sin cambios).
- CA 9. CUANDO un par no tiene velas o precio en vivo ENTONCES no se evalúa y no rompe la lista.
- CA 10. CUANDO pulso una fila ENTONCES se abre el gráfico en ese broker y par.
- CA 11. CUANDO un par de la watchlist ha dado una señal ENTONCES una columna R muestra el precio actual medido en R desde esa última señal: entrada al cierre de la vela del cruce, 1R hasta el stop, el extremo a dos velas o menos del último valle (compra) o pico (venta) de la EMA 12 de M5 antes del cruce; positiva cuando el precio va a favor; vacía (—) antes de la primera señal. Nunca baja de -1R: cuando el precio llega al stop se queda en -1R mientras M5 siga a favor, y pasa a vacía (—) cuando M5 vuelve a ponerse en contra, hasta la siguiente señal. A su lado, 1R en pips (de la entrada al stop) y el resultado en pips (la R por 1R). La R se ve en verde desde 2R y en dorado desde 1R; el contador de señales, 1 en verde, 2 en naranja y 3 o más en rojo. Una columna MFE (en R y en pips, con los mismos colores que la R) muestra lo más lejos que llegó el precio a favor de la última señal después de su vela, congelada al tocar el stop. Añadido tras el primer deploy, contrastado con el gráfico USDJPY del usuario del 2026-12-04 (stop dibujado 160.730, calculado 160.733).

## Fuera de alcance
- Sonido, push o cualquier aviso cuando un par entra o da una señal.
- Configuración de periodos de las EMA, temporalidades, brokers o pares.
- Abrir operaciones desde la lista.
- Historial de jornadas pasadas.
