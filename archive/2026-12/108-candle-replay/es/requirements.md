# 108 — Reproducción de velas

> Status: **closed**
> Épica: [manual-backtesting](../../../../epics/manual-backtesting/es/concept.md), spec candidata 1

## Contexto
El operador quiere repasar días pasados del mercado tal como ocurrieron: ver el gráfico en un instante elegido, sin nada posterior a la vista, y avanzar vela a vela. Hoy la única forma es desplazar el gráfico real hacia atrás, que enseña el futuro. Esta spec entrega la sección nueva Backtest con la reproducción en sí: broker, par, fecha, hora de inicio, temporalidad de avance, adelante y atrás, y uno o dos gráficos sincronizados. Las posiciones ficticias, la libreta, las sesiones guardadas y los dibujos llegan en las siguientes specs de la épica.

## Capas afectadas
- frontend

## Historias de usuario
- Como operador, quiero colocar el gráfico en una fecha y hora pasadas sin que se vea nada posterior, para leer el mercado como lo habría leído entonces.
- Como operador, quiero saltar a una fecha aleatoria, para practicar con días que no he elegido.
- Como operador, quiero avanzar y retroceder de vela en vela, para ver cómo se desarrolla el día a mi ritmo.
- Como operador, quiero dos gráficos en temporalidades distintas mostrando el mismo instante, para mantener el contexto de la temporalidad mayor mientras avanzo en la menor.

## Criterios de aceptación

### Sección
- AC 1. CUANDO el usuario abre el menú en escritorio ENTONCES hay una entrada Backtest que abre una sección con los gráficos y, debajo, la barra de backtesting.
- AC 2. CUANDO el usuario está en la sección ENTONCES elige un broker y uno de sus pares activos; el par vale para todos los gráficos de la sección.
- AC 3. CUANDO no se ha cargado ninguna fecha ENTONCES la zona de gráficos muestra un estado vacío que pide cargar una fecha.

### Barra
- AC 4. La barra contiene: fecha, botón de fecha aleatoria, hora de inicio, temporalidad de avance (M5, M15, H1, H4, D1), botones atrás y adelante, y el instante actual (fecha y hora).
- AC 5. CUANDO el usuario cambia el broker, el par, la hora de inicio o la temporalidad de avance ENTONCES el valor se recuerda en ese dispositivo para la siguiente visita.
- AC 6. CUANDO el usuario elige una fecha ENTONCES los gráficos se colocan en esa fecha a la hora de inicio. La hora de inicio va en el mismo reloj que muestran los gráficos.
- AC 7. CUANDO el usuario pulsa fecha aleatoria ENTONCES se toma al azar un día laborable con velas de todo el histórico de ese par en ese broker, el campo de fecha lo muestra y los gráficos se colocan en él a la hora de inicio.
- AC 8. CUANDO la fecha elegida no tiene velas de ese par (fin de semana, festivo, anterior al inicio del histórico) ENTONCES no se carga nada y la barra lo indica.

### Reproducción
- AC 9. CUANDO hay una fecha cargada ENTONCES cada gráfico muestra velas solo hasta el instante actual; no se ve nada posterior, tampoco al desplazar o hacer zoom.
- AC 10. CUANDO el usuario pulsa adelante ENTONCES el instante avanza una vela de la temporalidad de avance; CUANDO pulsa atrás ENTONCES retrocede una vela. Los fines de semana y los huecos sin velas se saltan.
- AC 11. CUANDO el instante se mueve ENTONCES un gráfico en la temporalidad de avance añade o quita una vela; un gráfico en una temporalidad menor añade o quita las velas de ese periodo; un gráfico en una temporalidad mayor mantiene su vela en curso, que crece o encoge hasta lo ocurrido en ese instante.
- AC 12. CUANDO el foco no está en un campo ENTONCES las flechas derecha e izquierda del teclado hacen lo mismo que adelante y atrás.
- AC 13. CUANDO el instante llega a la última vela cerrada del histórico ENTONCES adelante se desactiva; CUANDO llega a la primera ENTONCES atrás se desactiva.
- AC 14. CUANDO el usuario cambia la fecha, pulsa fecha aleatoria, o cambia de broker o de par ENTONCES la reproducción empieza de nuevo en el sitio nuevo. Cambiar la temporalidad de avance conserva el instante; cuando el avance nuevo es mayor y el instante cae dentro de una de sus velas, el instante retrocede al inicio de esa vela, así nunca se enseña nada posterior.

### Gráficos
- AC 15. La sección muestra un gráfico o dos lado a lado (split), como en Charts; cada gráfico tiene su temporalidad y todos comparten el instante.
- AC 16. CUANDO el usuario cambia la temporalidad de un gráfico ENTONCES el instante sigue siendo el mismo.
- AC 17. Los gráficos dibujan las medias móviles de las plantillas del usuario, calculadas solo con las velas hasta el instante.
- AC 18. Los gráficos de la sección no muestran datos en vivo: ni precio actual, ni posiciones, órdenes, alertas o dibujos del gráfico real, ni menú de operar.
- AC 19. CUANDO un gráfico no tiene velas de su temporalidad en el instante (su histórico empieza más tarde) ENTONCES ese gráfico muestra un estado vacío y el otro sigue funcionando.

## Fuera de alcance
- Móvil: la sección solo existe en escritorio; el menú de móvil no tiene entrada Backtest.
- Posiciones ficticias, spread y libreta (siguiente spec de la épica).
- Guardar y reabrir sesiones: salir de la sección o recargar la página pierde el instante.
- Dibujos en la sección.
- Reproducción automática (avanzar con temporizador).
- Ocultar la fecha en modo aleatorio.
- Exigir un mínimo de velas anteriores para una fecha aleatoria.
