# 072 — Estilo propio de líneas de tendencia y rectángulos

> Estado: **borrador**

## Contexto
Las líneas de tendencia y los rectángulos toman el color, el grosor y el estilo (continuo, discontinuo, punteado) de Settings › Display, iguales para todos los dibujos. Hoy lo único propio de cada dibujo es el doble clic, que rota el color por defecto → rojo → verde. El usuario quiere dar a cada línea o rectángulo su propio color, grosor y estilo desde el propio gráfico, y que Settings siga siendo el valor por defecto de los dibujos nuevos.

## Capas afectadas
- frontend (los dibujos se guardan como JSON en `drawings.items`: sin cambios en BD ni backend)

## Historias de usuario
- Como trader, quiero cambiar el color, el grosor y el estilo de una línea de tendencia o un rectángulo desde el gráfico, para distinguir mis niveles y zonas.
- Como trader, quiero que Settings siga siendo el valor por defecto de los dibujos nuevos, para dar estilo solo a los que importan.

## Criterios de aceptación
- CA 1. CUANDO hay una línea de tendencia o un rectángulo seleccionado y abro el menú contextual del gráfico ENTONCES aparece la opción "Style…".
- CA 2. CUANDO elijo "Style…" ENTONCES se abre un panel pequeño con color, grosor y estilo de ese dibujo, con sus valores actuales.
- CA 3. CUANDO cambio un valor en el panel ENTONCES el dibujo cambia al momento y se guarda con los dibujos del gráfico (sigue tras recargar y en otros dispositivos).
- CA 4. CUANDO un rectángulo recibe un color ENTONCES el borde lo usa y el relleno sigue ese mismo color, como ahora.
- CA 5. CUANDO a un dibujo nunca se le ha cambiado el estilo ENTONCES sigue a Settings, también cuando Settings cambie después.
- CA 6. CUANDO cambio solo algunos valores de un dibujo ENTONCES los demás siguen a Settings.
- CA 7. CUANDO uso "Reset to default" en el panel ENTONCES el dibujo vuelve a seguir a Settings.
- CA 8. CUANDO hago doble clic en una línea de tendencia o un rectángulo ENTONCES el color sigue rotando por defecto → rojo → verde como ahora (solo el color).
- CA 9. CUANDO el gráfico está bloqueado ENTONCES no se ofrece "Style…".
- CA 10. CUANDO creo un dibujo nuevo ENTONCES usa los valores de Settings.

## Fuera de alcance
- Fibonacci, marcadores, símbolos y textos.
- Líneas horizontales (aún no existen).
- Color de relleno u opacidad aparte para los rectángulos.
- Copiar un estilo a otros dibujos.
