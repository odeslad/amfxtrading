# 075 — Watchlist: pantalla dividida, día de la lista y entrada activa

> Estado: **borrador**
> Sigue a: [073 — Watchlist](../../073-watchlist/es/requirements.md) · [074 — Watchlist: detalle de señales](../../074-watchlist-signal-detail/es/requirements.md)

## Contexto
La watchlist (073) lista en vivo los pares de hoy y el detalle (074) muestra todas las señales de un par en un día debajo de la lista, con un único scroll. Para trabajar con los dos a la vez el trader quiere el detalle en la misma pantalla que la lista, estudiar un día pasado en la propia lista y ver de un vistazo qué entrada está activa ahora mismo.

## Capas afectadas
- backend (la watchlist de un día pasado)
- frontend (pantalla dividida, selector de día de la lista, marca de entrada activa)

## Historias de usuario
- Como trader, quiero la lista y el detalle en una misma pantalla con su propio scroll, para leer las señales de un par sin perder la lista.
- Como trader, quiero elegir el día de la lista, para repasar cómo estaba la watchlist un día pasado.
- Como trader, quiero ver qué par tiene una entrada para tomar ahora mismo, para no perderla.

## Criterios de aceptación
- CA 1. CUANDO pulso el botón de detalle de un par en escritorio ENTONCES la pantalla se divide: la lista ocupa los dos tercios de arriba y el detalle el tercio de abajo, cada uno con su scroll; sin detalle abierto la lista ocupa toda la pantalla.
- CA 2. CUANDO cierro el detalle ENTONCES la lista vuelve a ocupar toda la pantalla.
- CA 3. CUANDO estoy en móvil ENTONCES el detalle sigue debajo de la lista con un único scroll, como ahora.
- CA 4. CUANDO se muestra la lista ENTONCES tiene un selector de día (por defecto hoy) junto al resto de filtros.
- CA 5. CUANDO elijo un día pasado ENTONCES la lista muestra todos los pares en seguimiento ese día, reconstruidos con las velas guardadas y las mismas reglas, con sus valores al final de ese día (distancias, estado de M5, señales, R, Day R…), y no se mueve en vivo; From, Target, Broker y Total siguen funcionando.
- CA 6. CUANDO abro el detalle desde la lista ENTONCES su día toma el de la lista; después el detalle conserva su propio selector de día.
- CA 7. CUANDO la última señal de un par cruzó en la vela de M5 que acaba de cerrar (hoy, durante los 5 minutos siguientes) ENTONCES aparece un punto naranja parpadeante junto a su símbolo, que desaparece al cerrar esa vela.
- CA 8. CUANDO la lista muestra un día pasado ENTONCES no aparece ninguna marca de entrada activa.
- CA 9. CUANDO el detalle muestra una señal ENTONCES muestra también su MAE antes del MFE (lo más que fue el precio en contra entre la entrada y el MFE, en R nunca por debajo de -1R y en pips) y su hora; la columna "MFE p" se llama "MFE Pips".

## Fuera de alcance
- Un gráfico en el detalle.
- Cambiar el tamaño de la división arrastrando.
