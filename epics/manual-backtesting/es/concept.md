# Backtesting manual — concepto

## Contexto

El operador quiere practicar sobre días pasados del mercado: cargar un día, ver el gráfico tal como estaba en ese momento, avanzar vela a vela y abrir operaciones ficticias cuyos resultados se cuentan.

Hoy la única forma de hacerlo es desplazar el gráfico real hacia atrás, que enseña el futuro, y apuntar los resultados a mano.

Este es un documento de concepto, no una spec técnica. Recoge las decisiones de producto acordadas durante la exploración y las specs en las que se partiría la épica.

## Visión

- Una sección nueva en el menú, parecida a Charts, con una barra de backtesting debajo de los gráficos.
- Un broker y un par por sesión, elegidos por el operador.
- Uno o dos gráficos (split), como en Charts. Todos muestran el mismo instante, cada uno en su temporalidad.
- El operador carga una fecha concreta o una aleatoria, y los gráficos se colocan en esa fecha a una hora de inicio.
- Las flechas adelante y atrás mueven la sesión una vela de la temporalidad de avance.
- Las posiciones ficticias son simples: entrada a mercado en la vela actual con SL y TP, medidas en R.
- Una libreta lista las operaciones de la sesión con un total. No tiene relación con el libro de esquemas (`/book`).
- Una sesión se puede resetear, o guardar y reabrir más tarde para continuar donde se dejó.

## Cómo funciona

1. El operador abre la sección y elige broker y par.
2. En la barra inferior el operador fija la hora de inicio y la temporalidad de avance. La barra recuerda los últimos valores usados.
3. El operador carga una fecha, concreta o aleatoria. La fecha queda visible en los dos casos.
4. Los gráficos muestran velas solo hasta ese instante. No se ve nada posterior.
5. Cada pulsación de la flecha adelante añade una vela de la temporalidad de avance. Los gráficos en una temporalidad mayor no añaden vela: su vela en curso crece, como pasaría en vivo.
6. El operador abre una compra o una venta con SL y TP en la vela actual.
7. Al avanzar la sesión, el sistema comprueba si se tocó el SL o el TP y apunta el resultado en la libreta.
8. El operador puede mover SL y TP, o cerrar la posición a mano, en cualquier momento.
9. La flecha atrás retrocede la sesión y deshace lo ocurrido después de ese instante.
10. El operador resetea la libreta o guarda la sesión.

## Detalles

### Barra inferior

| Control | Comportamiento |
|---|---|
| Fecha | Una fecha concreta elegida por el operador |
| Aleatoria | Una fecha al azar de todo el histórico del par en ese broker, sin fines de semana |
| Hora de inicio | La hora del día en la que se colocan los gráficos al cargar una fecha |
| Temporalidad de avance | El tamaño de cada paso adelante o atrás |
| Adelante / atrás | Mueven un paso; también con las flechas del teclado |
| Spread | El spread que se aplica a las posiciones ficticias |

### Gráficos sincronizados

- Todos los gráficos de la sesión comparten un instante.
- Cada gráfico conserva su temporalidad y las plantillas de medias móviles del operador.
- Ejemplo: avanzando en M5 con un gráfico en M5 y otro en H1, el de M5 añade una vela y la vela en curso del de H1 crece esos cinco minutos.

### Posiciones ficticias

| Tema | Decisión |
|---|---|
| Entrada | Solo a mercado, en la vela actual |
| Niveles | SL y TP, los dos se pueden mover mientras la posición está abierta |
| Cierre | Por SL, por TP o a mano |
| Resultado | En R |
| Comprobación de SL/TP | Siempre con las velas de M5, también cuando la temporalidad de avance es mayor. Gana lo que se toque primero. |
| La misma vela de M5 toca SL y TP | El sistema pregunta al operador qué pasó |
| Spread | Se aplica a las compras al entrar y a las ventas al salir. El R lo incluye. |

### Spread

- Al empezar una sesión, el campo se rellena con el spread medio de los últimos 10 minutos de ese par en ese broker.
- El operador puede cambiarlo.
- Si el broker está desconectado o el mercado cerrado no hay valor: el campo queda vacío y el operador escribe uno, o se conserva el último usado.

### Retroceder

Retroceder deshace. Todo lo ocurrido después del nuevo instante desaparece:

- Una posición cerrada después de ese instante vuelve a estar abierta.
- Una posición abierta después de ese instante se elimina.
- Un cambio de SL o TP hecho después de ese instante se revierte.

### Libreta

- Una lista de las operaciones de la sesión: fecha y hora, dirección, entrada, salida y resultado en R.
- Un total en R.
- **Resetear** vacía la libreta.
- **Guardar** conserva la sesión: broker, par, instante, posiciones abiertas, libreta y dibujos.
- Una sesión guardada se puede reabrir y continuar donde se dejó.

### Dibujos

- Las mismas herramientas de dibujo que en Charts.
- Los dibujos hechos en una sesión de backtesting pertenecen a esa sesión. No aparecen en el gráfico real, y los dibujos del gráfico real no aparecen en la sesión.
- Se guardan con la sesión.

## Alcance por fases

### Primera versión

- Reproducción de velas con gráficos sincronizados.
- Posiciones ficticias y libreta.
- Sesiones guardadas.
- Dibujos dentro de la sesión.

### Más adelante

- Órdenes pendientes (limit y stop).
- Cierres parciales.
- Lotes, dinero y un balance ficticio.
- Estadísticas entre sesiones.
- Varios pares en la misma sesión.

## Specs candidatas

Cada spec incluye una maqueta aprobada por el operador antes de implementar.

| # | Spec | Qué entrega |
|---|---|---|
| 1 | Reproducción de velas | La sección nueva: broker, par, fecha concreta o aleatoria, hora de inicio, temporalidad de avance, adelante y atrás, uno o dos gráficos sincronizados con medias móviles. Todavía sin posiciones. |
| 2 | Posiciones ficticias y libreta | Compra y venta con SL y TP, spread, cierre manual, mover niveles, comprobación con M5, la pregunta en caso de empate, deshacer al retroceder, libreta con R y total, resetear. |
| 3 | Sesiones guardadas | Guardar, listar, reabrir y continuar, borrar. |
| 4 | Dibujos en el backtesting | Dibujar durante una sesión y guardar los dibujos con ella. |

La spec 1 ya es útil por sí sola para repasar días pasados. La spec 4 puede ir antes que la 3 si los dibujos se echan en falta pronto.

## Preguntas abiertas

- Los atajos de teclado exactos.
- Qué pasa cuando el histórico de M5 del par no llega tan atrás como el de las temporalidades mayores en la fecha elegida.
- Si una fecha aleatoria debe garantizar un mínimo de velas anteriores para tener contexto.
