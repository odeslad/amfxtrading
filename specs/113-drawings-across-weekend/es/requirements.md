# 113 — Dibujos que conservan su sitio al cruzar el fin de semana

> Estado: **borrador**

## Contexto

Un dibujo (línea, rectángulo, Fibonacci, marcador, símbolo, texto) se mantiene en el gráfico por posición de vela y se guarda por hora y precio. Cada vez que cambian las velas del gráfico, cada dibujo se convierte a horas con las velas antiguas y de vuelta a posiciones con las nuevas (`DrawingTools.setCandleIndex`). En Backtest eso ocurre en cada paso.

Un punto **por delante de la última vela** no tiene vela debajo, así que su hora se calcula suponiendo que las velas siguen al ritmo de las dos últimas (`logicalToTime` y `timeToLogical` en `frontend/src/features/chart/DrawingTools.ts`). Al cruzar el fin de semana fallan dos cosas:

- Cuando aparece la primera vela del lunes, las dos últimas velas son la del viernes y la del lunes, separadas por más de dos días. Esa distancia se toma como la duración de una vela, el punto se coloca con ella y, en el paso siguiente, se guarda en el sitio equivocado. No vuelve.
- La hora de un punto por delante cuenta el sábado y el domingo como si tuvieran velas. Pasado el fin de semana, esa hora corresponde a una vela real más a la izquierda de donde se dibujó el punto.

El usuario lo ve en Backtest: al avanzar hasta un fin de semana con líneas dibujadas por delante, el extremo de la línea salta a otro lugar del gráfico. El mismo código dibuja en Charts, donde pasaría cada lunes con una línea que se prolonga por delante.

## Capas afectadas

- frontend

## Historias de usuario

- Como operador, quiero que una línea dibujada por delante del precio se quede en las mismas velas cuando pasa el fin de semana, para que las directrices y canales que proyecto sigan significando lo que dibujé.

## Criterios de aceptación

- CA 1. CUANDO un punto de un dibujo está por delante de la última vela y el gráfico recibe velas nuevas de la misma semana ENTONCES el punto se queda en la misma posición de vela.
- CA 2. CUANDO el gráfico recibe la primera vela después de un fin de semana ENTONCES cada punto por delante de la última vela se queda en la misma posición de vela que tenía antes de esa vela (sin salto), en M5, M15, H1, H4 y D1.
- CA 3. CUANDO un punto se dibuja un número de velas por delante de la última y las velas llegan hasta él ENTONCES queda sobre la vela que está ese número de velas después de aquella desde la que se dibujó, haya o no un fin de semana en medio, siempre que el mercado abra el lunes a su hora habitual.
- CA 4. CUANDO el gráfico es semanal (W1) ENTONCES los puntos por delante siguen a una vela por semana, sin saltarse fines de semana.
- CA 5. CUANDO las dos últimas velas están más separadas que una vela (fin de semana, festivo, horas que faltan) ENTONCES la duración de una vela sigue siendo la de la temporalidad.
- CA 6. CUANDO un dibujo tiene todos sus puntos sobre velas existentes ENTONCES se coloca exactamente igual que hoy.
- CA 7. CUANDO se carga un dibujo guardado antes de este cambio ENTONCES se carga sin error; un punto guardado por delante de la última vela puede quedar a unas pocas velas de donde se veía, una vez.
- CA 8. El comportamiento es el mismo en Charts y en Backtest (una sola implementación).

## Fuera de alcance

- Festivos y otros cierres dentro de la semana: un punto por delante que cruza uno se sigue desplazando las velas que faltan.
- Las primeras horas de la semana que le faltan al histórico de `forextester` hasta junio de 2026 (spec 112): un punto por delante queda desplazado esas velas en esos lunes.
- Puntos anteriores a la primera vela cargada.
- Cualquier cambio en el formato guardado de los dibujos o en el backend.
- Nada visible: no cambia ningún control, color ni texto, así que no hay maqueta.
