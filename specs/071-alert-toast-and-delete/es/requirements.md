# 071 — Alertas: aviso en pantalla y borrado con Supr

> Estado: **borrador**

## Contexto
Cuando salta una alerta de precio o de cruce de medias, la app suena y la campanilla del gráfico parpadea, pero nada en pantalla dice qué alerta ha saltado. En el gráfico una línea de alerta ya se puede seleccionar, pero la tecla Supr solo borra dibujos; una alerta se borra desde el panel de alertas.

## Capas afectadas
- frontend

## Historias de usuario
- Como operador en escritorio, quiero un aviso que diga qué alerta ha saltado y se quede hasta que lo cierre, para no perderlo si no estoy mirando.
- Como operador, quiero ir desde ese aviso al gráfico de la alerta, para ver el movimiento enseguida.
- Como operador, quiero borrar la alerta seleccionada con Supr, como hago con los dibujos, para no tener que abrir el panel de alertas.

## Criterios de aceptación
- AC 1. CUANDO salta una alerta de precio del usuario en escritorio (más de 768 px) ENTONCES aparece un aviso en cualquier pantalla con el broker, el par, el precio y la dirección (p. ej. `DARWINEX · EURUSD crossed above 1.10000`).
- AC 2. CUANDO salta una alerta de cruce de medias del usuario en escritorio ENTONCES el aviso muestra el broker, el par, la temporalidad y la dirección (p. ej. `Cross · DARWINEX · GBPUSD · H1 · up`).
- AC 3. El aviso se queda hasta que el usuario lo cierra; varios avisos se apilan, el más reciente arriba.
- AC 4. CUANDO el usuario pulsa View en un aviso ENTONCES la app abre el gráfico en ese broker y par (y en la temporalidad de la alerta si es de cruce) y el aviso se cierra.
- AC 5. En móvil no se muestra aviso; el sonido y las notificaciones push siguen como hoy.
- AC 6. CUANDO hay una línea de alerta seleccionada en el gráfico y el usuario pulsa Supr ENTONCES la alerta se borra sin confirmación y se muestra un aviso breve "Alert deleted"; Supr sigue borrando el dibujo seleccionado cuando no hay alerta seleccionada.
- AC 7. Un gráfico bloqueado no borra alertas con Supr.

## Fuera de alcance
- Cambios en cómo saltan las alertas, su sonido o las notificaciones push.
- Estilo propio de cada línea de tendencia y rectángulo (spec 072).
