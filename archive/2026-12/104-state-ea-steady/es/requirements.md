# 104 — Un EA de estado que mantiene el ritmo

> Estado: **borrador**
> Origen: [101-news-load](../../../archive/2026-12/101-news-load/es/verification.md) — el bloqueo con noticias está en el EA de estado.

## Contexto

Durante las noticias la app se bloquea: las cuentas se ponen en gris y los gráficos pierden el precio mientras MT4 sigue funcionando fluido. La spec 101 lo midió: el backend lee el pipe sin retraso, y en la noticia del 2026-12-09 a las 20:00 el EA de estado no registró ningún timeout de escritura en el pipe, así que simplemente dejó de enviar. Incluso en calma el EA de estado (`HttpBridgeState` v3.18) envía unos 280 lotes de ticks por minuto en vez de 600, de 38 a 56 mensajes de posiciones y cuenta en vez de 60, y se queda callado de 2 a 7 s cada minuto.

La causa es su único temporizador de 100 ms. Cada vuelta lee unos 390 valores de MT4 (precio más apertura, máximo, mínimo y hora de seis temporalidades para 15 pares) y monta el mensaje pegando textos. Una vez por minuto esa misma vuelta reescribe además 90 ficheros de velas de 100 barras, `history.json`, `positions.json` y revisa la lista de símbolos del broker. Una vuelta que tarda más de 100 ms hace que MT4 se salte las siguientes, así que con carga el EA se calla.

Esta spec hace que cada vuelta sea ligera y constante, sea cual sea el volumen de ticks, sin cambiar lo que recibe el backend.

## Capas afectadas

- ea

## Historias de usuario

- Como trader, quiero que precios, posiciones y cuentas sigan actualizándose durante una noticia, para poder actuar sobre lo que veo.
- Como operador, quiero que el EA me avise cuando una vuelta va lenta, para poder rastrear un nuevo bloqueo sin adivinar.

## Criterios de aceptación

- CA 1. CUANDO el EA de estado hace una vuelta de 100 ms ENTONCES solo lee de MT4 el precio de cada par; la apertura, el máximo y el mínimo de la vela en curso de cada temporalidad los lleva él a partir de esos precios, y solo lee la vela de MT4 cuando empieza una vela nueva o una vez por segundo para corregirla.
- CA 2. CUANDO el EA envía un lote de ticks ENTONCES el mensaje tiene los mismos campos y formato que hoy, así que el backend no necesita cambios.
- CA 3. CUANDO toca el trabajo de ficheros de cada minuto ENTONCES se hace a trocitos, como mucho un fichero de velas por vuelta; cada fichero conserva sus 100 últimas barras, para que el backend pueda seguir rellenando un hueco tras una caída.
- CA 4. CUANDO el historial de la cuenta no ha cambiado ENTONCES `history.json` no se reescribe; se escribe cuando cambia el número de órdenes del historial, como hoy, y una vez al arrancar.
- CA 5. CUANDO el EA funciona ENTONCES ya no escribe `positions.json` (no lo lee nadie).
- CA 6. CUANDO una vuelta tarda más de 300 ms ENTONCES el EA apunta su duración en la pestaña Expertos, como mucho una línea cada 10 s.
- CA 7. CUANDO el EA nuevo corre en producción con el mercado en calma ENTONCES el medidor (`pipe_samples`) muestra cerca de 600 lotes de ticks y 60 posiciones y cuentas por minuto en cada broker, y ningún silencio de más de 1 s.
- CA 8. CUANDO llegue la próxima noticia ENTONCES precios, posiciones y cuentas siguen actualizándose en la app.

## Fuera de alcance

- El EA de órdenes (`HttpBridgeCommands`).
- Cualquier cambio en backend o frontend.
- Enviar solo los pares cuyo precio ha cambiado.
- Pasar el trabajo de ficheros a un tercer EA (posible más adelante si el CA 7 sigue mostrando vueltas lentas por culpa de los ficheros).
- El histórico completo de velas que se escribe al arrancar y la sincronización manual de velas (spec 049): sin cambios.
