# 090 — Posiciones fijadas en el menú lateral

> Estado: **borrador**

## Contexto
Seguir una posición abierta obliga a ir a Journal › Positions y salir del gráfico. El menú lateral de escritorio (44 px, se abre a 180 px al pasar el ratón) tiene hueco libre debajo de las secciones.

## Capas afectadas
- frontend

## Historias de usuario
- Como trader, quiero fijar posiciones abiertas y verlas abajo del menú lateral, para seguirlas desde el gráfico sin ir a Journal.

## Criterios de aceptación
- CA 1. CUANDO pulso la chincheta de una fila de Journal › Positions ENTONCES esa posición queda fijada (otro clic la quita).
- CA 2. CUANDO hago clic derecho sobre una posición en el gráfico ENTONCES el menú contextual ofrece Pin / Unpin.
- CA 3. CUANDO el menú lateral está plegado ENTONCES cada posición fijada se ve como un punto verde (ganando) o rojo (perdiendo) con su P&L abreviado.
- CA 4. CUANDO el menú lateral se abre al pasar el ratón ENTONCES cada posición fijada muestra par, broker, lado (compra/venta) y P&L en vivo.
- CA 5. CUANDO pulso una posición fijada ENTONCES se abre el gráfico en ese broker y par.
- CA 6. CUANDO una posición fijada se cierra ENTONCES sale sola de la lista.
- CA 7. Las fijadas se guardan en el dispositivo y sobreviven a una recarga.

## Fuera de alcance
- Órdenes pendientes; móvil (no hay menú lateral en móvil); sincronizar las fijadas entre dispositivos.
