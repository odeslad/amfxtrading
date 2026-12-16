# 109 — Posiciones y libreta del backtest · Diseño

## Enfoque

Las posiciones y la libreta viven en el frontend, en memoria, dentro de la sección Backtest de la spec 108. Son datos simples movidos por funciones puras: abrir, modificar, cerrar, resolver un tramo de velas de M5, deshacer hasta un instante. No se guarda nada en la base de datos y nada llega a las rutas de operativa. El único cambio de backend es una ruta pequeña que da el spread medio de un par en los últimos 10 minutos.

### Modelo de posición

| Campo | Significado |
|---|---|
| `id` | Número local, que también hace de "ticket" para el gráfico |
| `broker`, `symbol`, `side` | Dónde y en qué sentido |
| `openInstant` | Instante de la reproducción en el que se abrió |
| `entry` | Compra: precio + spread. Venta: precio |
| `initialSl` | SL de apertura; el R se mide siempre contra él |
| `sl`, `tp` | Niveles actuales (`tp` puede estar vacío) |
| `spread` | Spread en unidades de precio fijado al abrir |

Una operación cerrada añade `exit`, `exitInstant`, `reason` (`sl`, `tp`, `manual`) y `r`.

### Precios

- El precio actual es el cierre de la vela de M5 que termina en el instante. Es un bid.
- Compra: entra a bid + spread, sale a bid. Venta: entra a bid, sale a bid + spread.
- R = ganancia en precio ÷ distancia de `entry` a `initialSl`.

### Resolución

Cuando el instante avanza de `A` a `B`, las velas de M5 que cerraron en `(A, B]` se recorren en orden para cada posición abierta:

| Lado | Toca SL cuando | Toca TP cuando |
|---|---|---|
| Compra | mínimo ≤ SL | máximo ≥ TP |
| Venta | máximo + spread ≥ SL | mínimo + spread ≤ TP |

- Un solo toque: la posición se cierra en el nivel, con la hora de cierre de la vela como instante de salida.
- Los dos en la misma vela: la posición espera al operador. El paso se completa para los gráficos y para las demás posiciones, un diálogo pregunta cuál fue primero, y adelante y atrás quedan bloqueados hasta que se responde. La respuesta cierra la posición en esa vela.

Esto cambia la redacción del AC 13: la reproducción no se detiene a mitad de paso en la vela de M5, termina el paso y pregunta antes de seguir. Detenerse a mitad dejaría el instante fuera de la rejilla del avance, que la spec 108 evita.

### Órdenes pendientes

Una orden pendiente es una posición que todavía no está en el mercado: los mismos datos, guardados en su propia lista, con `entry` como el precio que espera. Se coloca desde el menú de clic derecho del gráfico.

| Orden | Se ejecuta cuando (vela M5) |
|---|---|
| Buy limit (entrada por debajo del precio) | mínimo + spread ≤ entrada |
| Buy stop (entrada por encima) | máximo + spread ≥ entrada |
| Sell limit (entrada por encima del precio) | máximo ≥ entrada |
| Sell stop (entrada por debajo) | mínimo ≤ entrada |

- En cada vela M5 del tramo se comprueban primero las órdenes y después las posiciones; una orden colocada en el instante `T` se comprueba desde la primera vela que cierra después de `T`.
- Una orden ejecutada pasa a ser una posición abierta a su entrada, con `initialSl` = el SL que tiene en ese momento; su SL y su TP se comprueban desde la vela siguiente.
- Si la vela que ejecuta toca además el SL o el TP, la posición espera como en un empate: el diálogo ofrece cada nivel tocado y «Sigue abierta». Reutiliza el estado del empate con la lista de respuestas permitidas.
- La validación de los niveles es la de una posición nueva medida desde la entrada en lugar del precio actual. Una entrada igual al precio actual se rechaza: eso es una orden a mercado.
- Colocar, cambiar, cancelar y ejecutar se registran, así que retroceder los deshace.

El gráfico dibuja una orden pendiente con los tipos pendientes que ya conoce (limit y stop, con la línea de entrada en su propio color); con `positionLabel` el texto es el de la sección. Una opción más permite arrastrar la línea de entrada de una orden pendiente, como su SL y su TP: Charts mueve las pendientes desde su panel, no arrastrando, y no la activa.

### Histórico de M5

- La sección carga una ventana de M5 alrededor del instante con el mismo hook que usan los gráficos.
- Buy y Sell se activan solo cuando una vela de M5 termina exactamente en el instante (AC 5).
- Con posiciones abiertas, adelante espera a que la ventana de M5 cubra el instante siguiente.

### Deshacer

Cada cambio (abrir, modificar, cerrar) se anota con su instante y el estado anterior. Retroceder al instante `T` recupera el estado anterior al primer cambio anotado posterior a `T` y descarta el resto de anotaciones. Cargar otra fecha, Random, o cambiar de broker o de par vacía las anotaciones (AC 19).

### Gráfico

`LightweightChart` ya dibuja posiciones con líneas de entrada, SL y TP, arrastra SL y TP, y tiene botón de cerrar y acción de editar en la etiqueta. La sección le pasa las posiciones abiertas con la forma que espera. Dos añadidos pequeños y opcionales:

- `positionLabel`: una función que escribe el texto de cada línea, para que Backtest muestre R (`BUY @ 1.08520  +0.40 R`) donde Charts muestra lotes y dinero.
- Una forma de descartar un nivel arrastrado que la sección rechaza (AC 7), para que la línea vuelva a su sitio.

El formulario de posición nueva muestra un borrador en el gráfico como una posición más; arrastrar su línea de SL o de TP rellena el formulario. Así es como un nivel se "coloca en el gráfico" (AC 1).

### Dibujos

`LightweightChart` ya tiene las herramientas de dibujo; la sección activa dos, línea y rectángulo, con dos botones en la barra de cada gráfico. Los dibujos se guardan en memoria por par y temporalidad y se devuelven al gráfico cuando se vuelve a montar, así que sobreviven a un cambio de fecha o de temporalidad. Nunca pasan por la ruta `/drawings` de Charts.

### Barra en una línea

La barra se aprieta: huecos menores, sin separadores, Random como botón de icono, etiquetas más cortas, botones de mover más estrechos y el instante en un tamaño menor. A 1440 px cabe en una línea; por debajo se parte.

### Spread

- Backend: `store/spreads.ts` guarda, por broker y par, la suma y el número de `ask − bid` en tramos de un minuto de los últimos 10 minutos, alimentado donde ya se guardan los ticks. `GET /symbols/spread?broker=&symbol=` responde `{ spread }` en unidades de precio, o `null` si no hubo ticks en ese tiempo.
- Frontend: lo pasa a pips, rellena el campo al cambiar de broker o de par, y recuerda el último valor por par en `localStorage` (`backtest.spreads`).

### Tal como quedó

Acordado con el usuario durante la implementación (AC 30–35); donde difiera de las secciones anteriores, esto es lo que hace el código.

- **Temporalidad base**: el gráfico visible de menor temporalidad. Sus velas sustituyen a M5 en todo lo anterior: el precio del instante es el cierre de la vela base que termina en él, y `resolve` recorre velas base (recibe la duración de la vela). El paso nunca es menor: las opciones menores se deshabilitan, un paso guardado menor se sube, y W1 es un paso. Un cambio de temporalidad de un gráfico que deje el instante dentro de una vela base retrocede al inicio de esa vela y deshace lo posterior. Una fecha y Random miran solo los gráficos visibles y el paso.
- **Apertura**: solo desde el menú de clic derecho. La barra no tiene Buy y Sell; tiene «SL · pips» y un selector 1R / 2R / 3R, guardados en `backtest.setup`, que dan a una entrada nueva su SL y su TP de partida.
- **Teclas**: Espacio y Retroceso avanzan y retroceden como las flechas derecha e izquierda.
- **Regla**: un tercer botón de herramienta en la barra de cada gráfico; la medida es la temporal de Charts.
- **Libreta**: un `SidePanel` acoplado dentro de una capa sobre los gráficos, que conservan su ancho; el ancho se arrastra (agarre visible en el borde) y se guarda en `backtest.setup`; las operaciones cerradas son filas de rejilla en vez de la `Table` compartida, para evitar el scroll horizontal.
- **Gráfico**: más props opcionales en `LightweightChart`, ninguna usada por Charts: `followEnd`, `endGapRatio` (la última vela a un tercio del borde derecho al cargar) y `onMovePendingEntry`. Cada gráfico recibe las 1500 velas más recientes y pide más al desplazarse hacia atrás.
- **Maqueta**: los lienzos 1, 2, 5 y 7 aún muestran los botones Buy y Sell, la libreta acoplada y el aviso de M5; no se redibujaron.

## Cambios por capa

### backend

| Archivo | Cambio |
|---|---|
| `src/store/spreads.ts` + prueba | Spread medio móvil de 10 minutos por broker y par |
| `src/index.ts` | Alimentar el almacén con cada tick |
| `src/routes/symbols.ts` | `GET /symbols/spread` |
| `docs/architecture.md` | La ruta nueva |

Sin cambios en la base de datos. El contrato EA ↔ backend no cambia.

### frontend

Nuevo en `features/backtest/`:

| Archivo | Para qué |
|---|---|
| `backtestPositions.ts` + prueba | Funciones puras: validar, abrir, modificar, cerrar, resolver, responder un empate, deshacer, R |
| `useBacktestPositions.ts` | Estado de la sesión: posiciones abiertas, operaciones cerradas, anotaciones, empate pendiente |
| `BacktestNotebook.tsx` + css | Panel acoplado: número, total en R, posiciones abiertas, operaciones cerradas, Reset |
| `BacktestPositionForm.tsx` + css | Panel acoplado: posición nueva y edición de posición |
| `BacktestTieDialog.tsx` + css | La pregunta cuando una vela toca SL y TP |

Se tocan:

| Archivo | Cambio |
|---|---|
| `BacktestPage.tsx` | Ventana de M5, resolución al avanzar, deshacer al retroceder, confirmaciones, paneles |
| `BacktestBar.tsx` | Campo de spread, Buy, Sell, botón de libreta, aviso sin M5; disposición en una línea |
| `BacktestChart.tsx` | Posiciones y borrador en el gráfico, arrastre, acciones de cerrar y editar; herramientas de línea y rectángulo |
| `features/chart/LightweightChart.tsx` | `positionLabel` y el descarte de un arrastre rechazado, los dos opcionales |

Se reutiliza de `shared/ui`: `SidePanel` (acoplado), `ConfirmDialog`, `NumberInput`, `Segmented`, `Button`, `Table`, `StatTile`, `Hint`. Sin dependencias nuevas.

### docs

`.claude/CLAUDE.md` recibe una sección corta de Backtest (specs 108 y 109) en el resumen de arquitectura del backend, donde se describen las demás funciones.

## Maqueta

https://claude.ai/artifact/MPqzPHp9Zc91D4JSd99SwQ

| Pantalla | Muestra |
|---|---|
| 1 · Open position + notebook | Líneas de posición con R en los dos gráficos, una línea y un rectángulo dibujados, la barra en una línea con spread, Buy, Sell y el botón de libreta, el panel de libreta |
| 2 · New position — form and draft lines | El formulario acoplado a la derecha y las líneas del borrador para arrastrar |
| 3 · Same candle touched SL and TP | La pregunta |
| 4 · Reset confirmation | La confirmación |
| 5 · Date without M5 — positions disabled | Buy y Sell desactivados y el aviso |
| 6 · Right-click menu on the chart | Buy, Sell, Buy at y Sell at al precio bajo el puntero |
| 7 · Pending order — form and lines | El formulario con el precio de entrada y las líneas de la orden en los gráficos |

Solo escritorio, como la sección.

## Riesgos

- **Componente de gráfico compartido**: los dos añadidos son opcionales y Charts no los activa; Charts debe comportarse exactamente igual que antes.
- **Etiquetas del gráfico**: el gráfico calcula el P&L en dinero de sus etiquetas con precios en vivo; con `positionLabel` debe saltarse ese camino por completo.
- **Huecos en M5**: una vela de M5 que falta no se comprueba; un nivel tocado solo dentro de un hueco se pierde. Aceptado.
- **Salida en el nivel**: una vela que abre más allá del SL sale igualmente en el SL. Aceptado (AC 12).
- **Memoria del spread en el backend**: un array pequeño por par que envía ticks; se vacía al reiniciar el backend, así que el campo queda vacío los primeros minutos tras un despliegue.

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Guardar las posiciones en la base de datos desde el principio | Guardar es la siguiente spec; hacerlo aquí mezcla dos cosas y dobla el tamaño |
| Detener la reproducción en la vela de M5 de un empate | Deja el instante fuera de la rejilla del avance y exige un estado especial en cada gráfico |
| Calcular el spread en el frontend con los ticks en vivo | La sección tendría que estar suscrita 10 minutos antes de tener un valor |
