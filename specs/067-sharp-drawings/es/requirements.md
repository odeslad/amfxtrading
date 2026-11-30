# 067 — Dibujos nítidos

> Estado: **aprobada**

## Contexto
Las líneas de tendencia y los rectángulos se ven difuminados y flojos al lado de las líneas de posición y de alerta. Esas las dibuja la librería del gráfico a la resolución real de la pantalla y alineadas a sus píxeles. Los dibujos usan un lienzo propio que no tiene en cuenta la resolución de la pantalla (el navegador lo agranda en pantallas escaladas y móviles) y colocan las líneas entre dos píxeles, así que una línea de 1 px se reparte en dos a media intensidad.

## Capas afectadas
- frontend

## Historias de usuario
- Como operador, quiero que mis líneas de tendencia y rectángulos se vean tan nítidos y visibles como las líneas de posición y de alerta, para leerlos de un vistazo.

## Criterios de aceptación
- AC 1. CUANDO se dibuja una línea de tendencia o un rectángulo ENTONCES usa la resolución real de la pantalla, con cualquier zoom o escala y en el móvil.
- AC 2. CUANDO una línea es horizontal o vertical (incluidos los bordes del rectángulo) ENTONCES cae en píxeles enteros, con todo su color y el mismo grosor en todos los bordes.
- AC 3. CUANDO el estilo es discontinuo o punteado ENTONCES usa el mismo patrón que las líneas de posición y de alerta, en proporción a su grosor.
- AC 4. CUANDO se muestra un rectángulo ENTONCES su borde destaca y su relleno sigue dejando ver las velas.
- AC 5. CUANDO se está haciendo, arrastrando o seleccionando un dibujo ENTONCES se ve igual de nítido que terminado, tiradores incluidos.
- AC 6. Los demás dibujos de ese lienzo (Fibonacci, marcadores, símbolos, texto, regla, etiquetas de los rectángulos) mantienen su tamaño y su sitio, y también se ven nítidos.
- AC 7. CUANDO la ventana pasa a una pantalla con otra escala, o cambia el zoom del navegador, ENTONCES los dibujos siguen nítidos sin recargar.
- AC 8. Seleccionar, arrastrar, redimensionar y la pulsación larga funcionan como antes; los dibujos guardados y el color, estilo y grosor de Settings no cambian.

## Fuera de alcance
- Colores o grosores nuevos, o un color por dibujo.
- La capa de etiquetas de alertas y posiciones y los separadores de sesión.
- Backend y base de datos.
