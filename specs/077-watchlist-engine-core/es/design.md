# 077 — Engine de la watchlist: núcleo · Diseño

## Enfoque
Un módulo del backend, `src/engine/`, escucha a la watchlist: tras cada reconstrucción M5 de un par recibe sus señales, y en cada tick los precios. Para cada cuenta elegida mantiene como mucho una entrada del engine por par (una operación a mercado o una límite pendiente) y la gestiona con el camino de comandos actual. El stop y el Target van en la propia orden (SL, TP), así que esos los cierra el broker; el engine cierra en la siguiente señal y a las 23:00, y cancela las límites.

Sin cambios en el EA: `HttpBridgeCommands` ya acepta `magic` en `buy/sell/buylimit/selllimit`, `close` borra una orden pendiente, y `HttpBridgeState` reporta `magic`, `type` y `sl` de cada orden.

## db
Migración `NNN_engine` (SQL a mano):
- `engine_settings` — una fila: `on` (bool, por defecto false), `brokers` (text[], por defecto `{demo}`), `from_hour` (int, 23), `target` (float, 0 = Off), `spread_saving` (bool, true), `updated_at`.
- `engine_entries` — `id`, `broker`, `symbol`, `cross_at` (la señal), `direction`, `price`, `stop`, `ticket` (nulo hasta que responde el EA), `kind` (`market` | `limit`), `state` (`pending` | `open` | `done`), `reason` (por qué terminó), `created_at`, `updated_at`. Único `(broker, symbol, cross_at)` para que una señal se opere una sola vez.

## backend
- `bridge/send-command.ts` (sacado de `routes/commands.ts`): `sendCommand(broker, command)` → escribe `command.json` por la misma cola por broker y resuelve con el resultado del EA (`ok` + ticket, `error`, `cancelled`, `timeout`). La ruta mantiene encima su 202 + WS; el engine espera la promesa. Misma cola → el engine y el trader nunca escriben `command.json` a la vez.
- `watchlist.ts`: un pequeño gancho `onPairSignals(fn)` llamado tras cada reconstrucción con `{ broker, symbol, dayStart, signals }` (ningún otro cambio en la lista).
- `engine/engine-rules.ts` (puro, con tests):
  - `entryOrder(signal, ask, bid, spreadSaving)` → `market` o `limit` al precio de la señal.
  - `targetPrice(signal, target)` → TP o ninguno.
  - `limitStillValid(entry, bid, ask)` → false en cuanto el precio toca el stop.
  - `isManualChange(entry, position)` → el SL de la posición difiere del del engine.
- `engine/engine.ts`:
  - **Señal nueva** (la última señal del par es nueva, `crossedFrom` la hora From, engine encendido, broker elegido): cierra / cancela la entrada actual del par, calcula lotes con `calculateLots` (0,5% del balance, entrada = precio de la señal, SL = stop de la señal), envía la orden con `ENGINE_MAGIC`, SL y TP; guarda la entrada.
  - **Tick**: una límite pendiente cuyo stop se toca se cancela.
  - **Posiciones** (cada segundo): una límite que aparece como posición a mercado → `open`; una entrada que ya no aparece → `done` (stop, TP o a mano); un SL cambiado a mano → `done` (`manual`) y se deja en paz.
  - **Fin de sesión** (22:45 de Madrid en la vela M5 viva): cierra toda entrada abierta y cancela toda límite pendiente. **Horario de apertura**: las señales que cruzan de 22:45 a 02:00 no se operan. **Filtro de spread**: una señal se salta si el spread supera el doble de la media del par en 10 minutos (una muestra por segundo y par, en memoria).
  - **Cambio de día** (cambia el `d1_time` del tick): cierra toda entrada abierta y cancela toda límite pendiente de los brokers elegidos.
  - **Apagado**: no abre nada nuevo; lo abierto conserva SL/TP y se sigue cerrando en la siguiente señal y a las 23:00.
  - **Reinicio**: las entradas no `done` se recargan de `engine_entries` y se cotejan con las posiciones vivas por ticket y magic.
  - **El EA rechaza / no responde**: la entrada queda `done` con el motivo; sin reintentos.
  - Una línea `[ENGINE]` por acción (broker, par, hora de la señal, acción, motivo).
- Rutas `GET` / `PUT /engine/settings` (validadas: brokers conocidos, hora 0–23, target de los TARGETS de la lista).

## frontend
- Sección nueva del menú principal **Engine** (`/engine`), con carga diferida como las demás, con una pestaña **Settings** (la pestaña Status llega en la siguiente spec).
- `features/engine/EngineSettings.tsx` con `shared/ui`: `Toggle` (encendido con `StatusDot`), un `Chip` por broker (selección múltiple), `Select` From y Target (mismas opciones que la watchlist), el riesgo como texto (0,5%), una etiqueta con las reglas fijas (sin aperturas de 22:45 a 02:00, todo cerrado a las 22:45, se salta un spread mayor del doble de su media de 10 min), `Toggle` de ahorro del spread. Cada cambio se guarda al momento (`PUT`).

- **Icono de engranaje**: las operaciones ya llegan con `magic` desde `/trades` y las posiciones/órdenes lo llevan en el mensaje WS `positions`. Un `isEngineMagic(magic)` compartido (el mismo `ENGINE_MAGIC` del backend, expuesto por `GET /engine/settings`) muestra un pequeño icono azul de engranaje (SVG en línea) junto al par en el diario, Positions y Orders, y un filtro `Segmented` Source (All / Manual / Engine) en esas tablas.

## Flujo de datos
tick → reconstrucción de la watchlist → `onPairSignals` → engine → `sendCommand` → `command.json` → EA → `result.json` → engine → `engine_entries`; posiciones (pipe) → engine (llenados, stops, cambios a mano).

## Riesgos
- **Órdenes reales**: el engine arranca apagado y solo con DEMO elegida. La validación en producción se hace en DEMO.
- La lista valora una señal sustituida al precio de entrada de la siguiente; el engine cierra a mercado en ese momento, así que el spread y el deslizamiento hacen que la cuenta difiera un poco de la lista.
- Un backend local no debe operar: el engine solo arranca con `FEATURE_PIPE` encendido (sin ticks no hay señales) y los flags actuales mantienen apagado un arranque local.

## Maqueta
https://claude.ai/artifact/CuDVGv6VFzPia65pArEw1L — aprobada el 2026-12-06.
- Escritorio · Engine › Settings: interruptor, cuentas (chips múltiples), From, Target, riesgo 0,5%, ahorro del spread.
- Móvil · lo mismo, apilado.
- Escritorio · diario con el icono azul de engranaje y el filtro Source.
