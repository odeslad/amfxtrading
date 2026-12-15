# 109 — Posiciones y libreta del backtest

> Status: **draft**
> Épica: [manual-backtesting](../../../epics/manual-backtesting/es/concept.md), spec candidata 2
> Continúa: [108-candle-replay](../../../archive/2026-12/108-candle-replay/es/requirements.md)

## Contexto
La spec 108 entregó la sección Backtest: el operador coloca los gráficos en un instante pasado y avanza vela a vela. Esta spec añade la práctica en sí: compras y ventas ficticias con SL y TP que la reproducción resuelve al avanzar, y una libreta que lleva la cuenta en R. Nada de esto llega a un broker ni a las tablas de operativa. También trae las dos herramientas de dibujo que el operador necesita para leer el gráfico, líneas y rectángulos. Guardar sesiones llega en la siguiente spec de la épica.

## Capas afectadas
- frontend
- backend (solo el spread actual de un par; ver AC 9)

## Historias de usuario
- Como operador, quiero abrir una compra o una venta ficticia con SL y TP en la vela actual, para practicar entradas en un día pasado.
- Como operador, quiero que la reproducción cierre mis posiciones cuando se toca el SL o el TP, para que el resultado no dependa de mi memoria.
- Como operador, quiero mover el SL y el TP y cerrar a mano, para gestionar la operación como lo haría en vivo.
- Como operador, quiero una libreta con cada operación y el total en R, para ver cómo va la sesión.
- Como operador, quiero que retroceder deshaga lo ocurrido después, para poder repetir un tramo.

## Criterios de aceptación

### Apertura
- AC 1. CUANDO hay una fecha cargada ENTONCES la sección ofrece Buy y Sell. Una posición se abre con un lado, un SL (obligatorio) y un TP (opcional); el SL y el TP se pueden escribir o colocar en el gráfico.
- AC 2. CUANDO el SL no está en el lado de pérdida de la entrada, o el TP no está en el lado de ganancia, ENTONCES la posición no se puede abrir y el formulario dice por qué.
- AC 3. CUANDO se abre una posición ENTONCES su entrada es el precio actual de la reproducción (el cierre de la última vela mostrada): una compra entra a ese precio más el spread, una venta a ese precio.
- AC 4. Puede haber varias posiciones abiertas a la vez.
- AC 5. CUANDO no hay histórico de M5 para el instante actual ENTONCES Buy y Sell están desactivados y la sección indica que las posiciones necesitan velas de M5 en esa fecha.

### En el gráfico
- AC 6. CUANDO hay una posición abierta ENTONCES cada gráfico de la sección muestra sus líneas de entrada, SL y TP.
- AC 7. CUANDO el operador arrastra la línea del SL o del TP, o los edita en el formulario de la posición, ENTONCES el nivel cambia desde el instante actual en adelante; un nivel que cerraría la posición en el acto se rechaza.
- AC 8. CUANDO el operador cierra una posición a mano ENTONCES se cierra al precio actual: una compra a ese precio, una venta a ese precio más el spread.

### Spread
- AC 9. La barra tiene un campo de spread en pips. CUANDO el operador elige un broker y un par ENTONCES el campo se rellena con el spread medio de los últimos 10 minutos de ese par en ese broker; el operador puede cambiarlo, y el valor se aplica a las posiciones abiertas desde entonces.
- AC 10. CUANDO no hay spread reciente del par (broker desconectado, mercado cerrado) ENTONCES el campo conserva el último valor usado para ese par en ese dispositivo, o queda vacío; con el campo vacío el spread es 0.

### Resolución
- AC 11. CUANDO la reproducción avanza ENTONCES cada posición abierta se comprueba contra las velas de M5 del tramo recién mostrado, en orden, sea cual sea la temporalidad de avance. Una compra se cierra en su SL cuando el mínimo lo alcanza y en su TP cuando el máximo lo alcanza; una venta se comprueba con el spread sumado al máximo y al mínimo.
- AC 12. CUANDO una posición se cierra por SL o TP ENTONCES su precio de salida es el nivel, y la libreta recibe la fila.
- AC 13. CUANDO la misma vela de M5 toca el SL y el TP de una posición ENTONCES la reproducción termina el paso y pregunta cuál fue primero antes de poder moverse de nuevo; la respuesta cierra la posición en esa vela.
- AC 14. El resultado de una operación en R es su ganancia en precio dividida entre la distancia de la entrada al SL con el que se abrió la posición; mover el SL después no cambia esa distancia. El spread está incluido.

### Retroceder
- AC 15. CUANDO el operador retrocede ENTONCES todo lo ocurrido después del nuevo instante se deshace: una posición cerrada después vuelve a estar abierta, una posición abierta después desaparece con su fila, y un SL o TP movido después vuelve a lo que era. Avanzar de nuevo no lo recupera.

### Libreta
- AC 16. La sección tiene un panel de libreta que se abre y se cierra. Lista las operaciones cerradas de la sesión, la más reciente primero: par, fecha y hora de apertura, lado, entrada, salida, cómo se cerró (SL, TP o manual) y R, con el R en verde o rojo.
- AC 17. La libreta muestra el número de operaciones y el total en R; las posiciones abiertas se listan aparte con su R actual.
- AC 18. CUANDO el operador pulsa Reset y confirma ENTONCES la libreta se vacía y las posiciones abiertas se descartan; el instante se conserva.
- AC 19. CUANDO el operador carga otra fecha, pulsa Random o cambia de broker o de par ENTONCES la libreta conserva sus operaciones cerradas. Si hay posiciones abiertas, la sección pregunta antes y, al confirmar, las descarta. Lo ocurrido antes del cambio ya no se puede deshacer retrocediendo.

### Dibujos y barra
- AC 20. Cada gráfico de la sección tiene las herramientas de línea y de rectángulo de Charts, con la misma forma de dibujarlas, moverlas, cambiarles el estilo y borrarlas.
- AC 21. Un dibujo pertenece a la sesión, a su par y a la temporalidad en la que se dibujó, como en Charts: se vuelve a mostrar cuando ese gráfico regresa a ese par y temporalidad, también en otra fecha. No se muestra en el gráfico real, y los dibujos del gráfico real no se muestran aquí.
- AC 22. CUANDO la ventana mide 1440 px de ancho o más ENTONCES toda la barra cabe en una línea; en una ventana más estrecha se parte.

## Fuera de alcance
- Guardar y reabrir sesiones: salir de la sección o recargar la página pierde las posiciones, la libreta y los dibujos (siguiente spec de la épica).
- Las demás herramientas de dibujo de Charts (Fibonacci, regla, marcadores, marcas, texto).
- Órdenes pendientes (limit y stop), cierres parciales, lotes, dinero y balance ficticio.
- Marcas de las operaciones cerradas en el gráfico.
- Estadísticas más allá del número y el total en R.
- Texto o capturas por operación.
- Móvil.
