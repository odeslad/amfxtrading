# 074 — Watchlist: detalle de las señales de un par en un día

> Estado: **borrador**
> Sigue a: [073 — Watchlist](../../073-watchlist/es/requirements.md)

## Contexto
La watchlist (spec 073) muestra, para hoy, cada par que ha retrocedido a la zona de H1, con su contador de señales y la R, 1R, pips y MFE de su última señal. Para estudiar cómo evolucionan las señales de un par a lo largo de un día, el trader necesita todas las señales de ese par, no solo la última, y de cualquier día, no solo de hoy. Como la watchlist se reconstruye a partir de las velas guardadas, cualquier día pasado se puede repasar igual.

## Capas afectadas
- backend (repasa un par en un día y devuelve todas sus señales)
- frontend (panel de detalle bajo la lista)

## Historias de usuario
- Como trader, quiero abrir el detalle de un par desde la watchlist, para ver todas sus señales del día.
- Como trader, quiero elegir otro día, broker y par, para estudiar días pasados y pares que no están en la lista de hoy.

## Criterios de aceptación
- CA 1. CUANDO pulso el botón de detalle junto al símbolo de un par en la watchlist ENTONCES se abre un panel de detalle bajo la lista para ese broker, par y hoy.
- CA 2. CUANDO el detalle está abierto ENTONCES tiene sus propios selectores de día (con calendario, por defecto hoy), broker y par; el botón de la fila solo los rellena.
- CA 3. CUANDO se eligen día, broker y par ENTONCES el detalle muestra arriba si el par entró en la watchlist ese día, a qué hora y en qué sentido, o que no entró.
- CA 4. CUANDO el par dio señales ese día ENTONCES cada señal es una fila con: hora del cruce, precio de entrada, stop, 1R en pips, si tocó el stop y a qué hora, MFE en R y en pips y su hora, y el resultado en R y en pips (ahora para hoy, al final del día para un día pasado), con las mismas reglas y colores que la spec 073 (el resultado nunca por debajo de -1R). Una columna Exit dice cómo terminó cada señal: `stop HH:MM` (rojo), `next HH:MM` cuando la sustituyó la señal siguiente (gris, su resultado es el precio en ese cruce), `23:00` para una señal abierta de un día pasado, u `opened` (naranja) para la señal que sigue en marcha.
- CA 5. CUANDO el par no dio ninguna señal ese día ENTONCES el detalle lo dice.
- CA 6. CUANDO el día elegido no tiene velas de ese par ENTONCES el detalle dice que no hay datos de ese día.
- CA 7. CUANDO el día es hoy ENTONCES el detalle se actualiza al cerrar cada vela de M5.
- CA 8. CUANDO cierro el detalle ENTONCES desaparece y la lista se queda como estaba.
- CA 9. CUANDO estoy en móvil ENTONCES el detalle muestra las señales como tarjetas.
- CA 10. CUANDO la watchlist muestra un par ENTONCES una columna "Day R" suma la R de todas las señales del día: un stop cuenta -1R, una señal sustituida por la siguiente cuenta su R en esa entrada, la última se mueve con el precio actual. La columna "1R" se llama "Risk".
- CA 11. CUANDO elijo un objetivo (Off, 1, 1.5, 2, 3, 4 o 5R) junto al filtro de broker ENTONCES cada señal cuyo MFE lo alcanzó cuenta +objetivo en el Day R y en el Result del detalle; la elección se recuerda. En el detalle, Exit muestra `target HH:MM` (verde) cuando la señal lo alcanzó, y un Total junto a los filtros suma el Day R de los pares mostrados.
- CA 12. CUANDO elijo una hora "From" (23:00 por defecto, luego 00:00 … 22:00) ENTONCES el seguimiento sigue empezando a las 23:00, pero el contador, R, Risk, Pips, MFE, Day R, Total y el detalle solo cuentan las señales cuyo cruce es a esa hora o después; un par en seguimiento sin ninguna desde entonces muestra 0 señales y la R vacía.

## Fuera de alcance
- Un gráfico en el detalle (otra spec).
- Comparar varios pares o días a la vez.
- Exportar las señales.
