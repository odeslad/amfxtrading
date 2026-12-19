# 104 — Un EA de estado que mantiene el ritmo · Diseño

Solo cambia `ea/HttpBridgeState.mq4` (v3.18 → v3.19). Los mensajes del pipe, los ficheros del bridge y sus nombres no cambian: el backend y el EA de órdenes no necesitan nada.

## 1. La vuelta de 100 ms

Hoy cada vuelta lee, de cada par, el precio y `iTime`/`iOpen`/`iHigh`/`iLow` de seis temporalidades (26 lecturas por par, ~390 con 15 pares).

Vuelta nueva:

- **Precio:** `MarketInfo(MODE_BID/ASK)` por par, como hoy (2 lecturas por par).
- **Velas en curso llevadas por el EA:** un estado por par y temporalidad `{ time, open, high, low }`.
  - En cada vuelta: `high = max(high, bid)`, `low = min(low, bid)` (MT4 también construye sus barras con el bid).
  - **Vela nueva** en M5, M15, H1, H4 y D1: el inicio de la barra es `TimeCurrent() - TimeCurrent() % segundos`. Cuando pasa del `time` guardado, el estado empieza en esa hora con `open = high = low = bid`. `TimeCurrent()` es la hora del último tick del servidor, así que con el mercado cerrado no aparecen velas fantasma.
  - **W1** (las semanas no empiezan en un múltiplo de 7 días) solo cambia con la corrección de abajo.
  - **Corrección una vez por segundo:** el EA lee las seis temporalidades de MT4 (`iTime`/`iOpen`/`iHigh`/`iLow`) de todos los pares y sobrescribe su estado. Son ~360 lecturas por segundo en vez de ~3 900.
- **Mensaje:** mismos campos, mismo orden y mismo redondeo que hoy. Se monta con `StringAdd` en vez de cadenas de `+=` con temporales.

Efecto en el backend: el cambio de `<tf>_time` que marca una vela cerrada (spec 025) llega justo en la frontera en vez de con el primer tick de MT4 de la barra nueva; la vela cerrada se sigue guardando desde el último tick y la corrige el fichero del EA. Entre correcciones, un máximo o mínimo que el EA no vio (un pico dentro de 100 ms) aparece en menos de 1 s.

## 2. El trabajo de ficheros a trocitos

Hoy, una vez cada `STATE_EVERY_S` (60 s), una sola vuelta escribe `positions.json`, `account.json`, `history.json` y 90 ficheros de velas de 100 barras.

Nuevo:

- Cada 60 s empieza una **ronda**: `account.json` en la primera vuelta y después **un fichero de velas por vuelta** (par × temporalidad, 100 barras como hoy). Los 90 ficheros llevan 90 vueltas, unos 9 s.
- `history.json`: solo cuando cambia `OrdersHistoryTotal()` (ya se hace hoy, con `HISTORY_MIN_GAP_S`) y una vez al arrancar (la exportación completa). Desaparece la reescritura periódica.
- `positions.json`: se quita (no lo lee nadie; pendiente desde la spec 050).
- La lista de símbolos del broker (spec 056): sin cambios; solo se escribe cuando cambia su tamaño.
- Arranque: el histórico completo de velas se sigue escribiendo en `OnInit`, como hoy.

## 3. Aviso de vueltas lentas

`OnTimer` se mide con `GetMicrosecondCount()`. Una vuelta de más de 300 ms escribe `[STATE] Slow pass <ms> ms | broker: <nombre>`, como mucho una vez cada 10 s (con la peor desde la última línea).

## Flujo de datos

Sin cambios: EA → pipe (ticks 100 ms, posiciones y cuenta 1 s) → backend; EA → `bridge/*.json` → file watcher (5 s).

## Alternativas consideradas

- **Leer solo las temporalidades grandes una vez por segundo** (M5/M15 en cada vuelta): ~150 lecturas por vuelta. Más sencillo, pero sigue dependiendo de las respuestas de MT4 en cada vuelta.
- **Un tercer EA para los ficheros:** el aislamiento más fino, pero un EA más en 11 terminales, cada uno en su propio gráfico. Se guarda para más adelante si el aviso de vueltas lentas señala a los ficheros.

## Despliegue

El pipeline compila y distribuye el EA y recarga los terminales con AMFX-Watchdog. Sin deploy del backend.

## Riesgos

- **Vela distinta entre correcciones:** como mucho 1 s; las velas cerradas de la BD siguen viniendo de los ficheros de MT4.
- **Frontera de D1:** el D1 de MT4 empieza a las 00:00 hora del broker, que es lo que da `TimeCurrent() % 86400`; la corrección de cada segundo arregla cualquier broker distinto.
- **Estado erróneo tras cambiar la configuración:** la lista de pares se reconstruye y el estado de los pares nuevos arranca en la siguiente corrección.

## Vuelta atrás

Si el EA nuevo falla (velas distintas, silencios, vueltas lentas), se vuelve a la v3.18:

- **Qué hace la v3.18:** lee de MT4 el precio y la vela de las seis temporalidades en cada vuelta de 100 ms; escribe todos los ficheros en una sola vuelta cada 60 s. Último commit: `e9c2e5c` (`feat(ea): send and sync the weekly timeframe`).
- **Cómo:** `git revert` de los commits del EA de la spec 104 (o `git checkout e9c2e5c -- ea/HttpBridgeState.mq4` y commit), y push: el pipeline del EA compila, distribuye y recarga los terminales. No hay cambios de backend ni de BD que deshacer.
- **Qué mirar para decidir:** el medidor (`pipe_samples`: lotes por minuto y `maxGapS`), la vela en curso del gráfico frente a MT4 y las líneas `Slow pass` de la pestaña Expertos.
