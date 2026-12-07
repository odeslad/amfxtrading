# 073 — Watchlist · Diseño

## Enfoque
El backend evalúa por su cuenta todos los pares de todos los brokers que tienen el pipe vivo, haya o no una pantalla abierta. La watchlist del día se reconstruye a partir de las velas de M5 y H1 guardadas: al arrancar y, para cada par, en cada cierre de M5. Así un reinicio o un tick perdido se corrige en una vela de M5 como mucho, y no se guarda nada nuevo. Los ticks en vivo solo sirven para que un par entre al momento y para mantener las distancias al día. El frontend recibe la lista por REST al cargar y después por WS, más o menos una vez por segundo mientras algo cambie (las distancias se mueven con el precio).

## Backend

### `watchlist/` (módulo nuevo)
- **Estado de EMA por broker × par**, para H1 (24, 48) y M5 (12, 24).
  - Cuando se ve un par por primera vez, o tras un cierre de vela de H1 o M5 (la misma detección de cierre en el flujo de ticks que usan las alertas de EMA), el módulo lee las últimas 300 velas cerradas de esa temporalidad en `candles` y guarda el último valor cerrado de cada EMA (`calculateEma`).
  - **EMA en vivo** en cada tick: `prev + k · (bid − prev)`, con `k = 2 / (periodo + 1)`. Es el valor que muestra el gráfico para la vela en curso.
  - Un par sin velas suficientes, o sin bid, se salta (CA 9).
- **Reglas en cada tick**, con los valores en vivo:
  - **Tendencia de H1:** compra si EMA 24 > EMA 48; venta si está por debajo.
  - **Entrada (CA 1):** el par no está en la lista de hoy, el bid está dentro de [min(EMA 24, EMA 48), max(…)] y M5 está en contra de la tendencia. Con tendencia de compra, "en contra" es EMA 12 de M5 < EMA 24 en la última vela de M5 cerrada; con tendencia de venta, al revés.
  - **Salida (CA 4):** se comprueba en cada cierre de H1. Cuando la tendencia de las EMA de H1 cerradas deja de coincidir con el sentido de la entrada, la entrada se quita.
- **Señales (CA 3)**, en cada cierre de M5:
  - Cuando la EMA 12 de M5 cerrada cruza la EMA 24 a favor de la tendencia (en contra en el cierre anterior, a favor ahora), `signals += 1`.
  - Salir de la zona o cruzar la EMA 48 no cambia nada (CA 2).
- **Reconstrucción desde velas (la fuente de verdad):**
  - Al arrancar y, para cada par, en cada cierre de M5, el módulo lee las velas de M5 y H1 desde el inicio de la jornada (más 300 anteriores para las EMA) y repite el día vela a vela de M5.
  - Para cada vela de M5 usa las EMA de H1 de la última vela de H1 cerrada antes de ella. La tendencia de H1 sale de esas EMA.
  - **Entrada:** el rango mínimo–máximo de la vela toca la zona de H1 con M5 en contra de la tendencia. Que M5 esté en contra se mira en el cierre de M5 anterior.
  - **Señal:** un cierre de M5 en el que la EMA 12 cruza la EMA 24 a favor de la tendencia, con el par ya dentro y solo si una vela de M5 ha tocado la zona desde la señal anterior (la entrada cuenta como toque).
  - **Salida:** la tendencia de H1 cambia.
  - El resultado sustituye a la entrada del par en memoria, así la lista siempre coincide con las velas.
- **Niveles de la última señal (CA 11):** en cada señal el repaso guarda el cierre de la vela del cruce como precio y un stop: el último valle (compra) o pico (venta) local de la EMA 12 de M5 entre el último cruce en contra y la señal (su punto más extremo si no hay giro), y después el mínimo más bajo (máximo más alto) a dos velas o menos de él. La fila añade `r = (bid − precio) / |precio − stop|` (al revés en ventas), `null` antes de la primera señal.
- **En vivo (entre cierres):** un tick dentro de la zona con M5 en contra añade el par al momento. La siguiente reconstrucción lo confirma, porque el rango de esa vela de M5 incluye ese tick.
- **Jornada (CA 5):** la jornada es `tradingDayAt(now)` (spec 068: 23:00 de Madrid). La línea de la jornada en el gráfico marca el mismo rollover. Las entradas pertenecen a su jornada, así que un día nuevo empieza con la lista vacía. La jornada se comprueba en cada evaluación.
- **Instantánea:**
  - `getWatchlist()` devuelve las filas de hoy. Cada fila lleva: broker, símbolo, sentido, señales, enteredAt; pips del bid a la EMA 24 y a la EMA 48 de H1 (`(bid − ema) / pip`); separación de M5 (`(ema12 − ema24) / pip`, en vivo); y `m5` = `against` | `favour` (en vivo).
  - El tamaño del pip sale de `getPipSize`.
- **Emisión:** un temporizador cada 1 s manda `{ type: 'watchlist', rows }` a todos los clientes, solo si las filas redondeadas han cambiado.
- Detrás de `features.alerts` (el mismo interruptor que los demás evaluadores de ticks), así un backend local con los flags apagados no escribe en la tabla.

### BD
Ninguna. La lista se reconstruye desde `candles` siempre que hace falta.

### HTTP y WS
- `GET /watchlist` (con auth) → `{ day, rows }`.
- Mensaje WS `watchlist` `{ rows }`, a todos los clientes.

## Frontend
- **Ruta:** `/watchlist` sustituye a `/schemas`, y `/schemas` redirige a ella. La entrada del menú pasa a ser **Watchlist**, con el mismo icono de libro o un ojo. La página es `WatchlistPage` con `Tabs`: Watchlist | Schemas. La pestaña Schemas pinta el `BookPage` actual sin cambios (CA 8).
- **`useWatchlist`:** carga `GET /watchlist` y escucha el mensaje WS `watchlist`. También recarga al resincronizar el WS, como los grupos de entradas.
- **`WatchlistTable`:** hecha con la `Table` de `shared/ui`, que en móvil da tarjetas. Las columnas siguen la maqueta.
  - `Badge` para `against` / `favour`.
  - Orden: primero `against`, después por |separación de M5| de menor a mayor.
  - Un `EmptyState` cuando la lista está vacía.
  - Pulsar una fila abre `/chart?broker&symbol&timeframe=M5` (CA 10).
  - Una nota en la cabecera muestra "Day from 23:00 · N pairs · live".

## Flujo de datos
Ticks del EA (pipe) + `candles` → evaluador `watchlist` (memoria, reconstruida desde velas) → WS `watchlist` (1 s) / `GET /watchlist` → `useWatchlist` → tabla.

## Archivos
- Backend:
  - `src/watchlist/watchlist.ts` (estado y reglas)
  - `watchlist-rules.ts` (puro, con tests)
  - `src/routes/watchlist.ts`
  - `ws/ws.ts` (`broadcastWatchlist`)
  - `index.ts` (conexión)
- Frontend:
  - `features/watchlist/WatchlistPage.tsx`, `WatchlistTable.tsx`, `useWatchlist.ts` (+ CSS)
  - `app/Router.tsx`
  - `app/layout/AppLayout.tsx` (menú)

## Riesgos
- **Carga.** El trabajo por tick son unas pocas multiplicaciones por par. Una reconstrucción lee un día de velas de M5 y 300 de H1 de un par. Se hace en cada cierre de M5 (todos los pares, escalonados) y para todos los pares al arrancar: unos cientos de consultas ligeras cada 5 minutos.
- **Velas que faltan.** La reconstrucción depende de las velas guardadas. Si el EA también está caído, ese tramo falta hasta que lleguen las velas o se sincronicen.
- **Arranque de las EMA.** Con 300 velas cerradas la EMA 48 de H1 tiene un valor estable. Un par con menos velas se salta.
- **Hora del broker y jornada.** La jornada usa el reloj de Madrid, igual que el P&L del día. Las horas de las velas siguen en hora del broker y solo sirven para detectar los cierres.

## Maqueta
https://claude.ai/artifact/8tH9ztDEQHivFJxLjhPa4v — aprobada.
- Escritorio · pestaña Watchlist
- Móvil · Watchlist en tarjetas
- Escritorio · vacía (ningún par todavía hoy)
