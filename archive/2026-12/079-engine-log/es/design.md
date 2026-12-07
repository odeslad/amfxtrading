# 079 — Log del engine · Diseño

## db
`engine_events`: `id` (serial), `at` (timestamptz, por defecto now), `broker` (text, null en un cambio de ajustes), `symbol` (text, null), `cross_at` (timestamptz, null), `direction` (text, null), `action` (text), `detail` (text), índices en `(at desc)` y `(broker, at desc)`. Migración escrita a mano `2026120712xxxx_engine_events`.

## backend
- `engine/engine-events.ts`:
  - `recordEngineEvent({ broker, symbol, crossAt, direction, action, detail })`: escribe la línea `[ENGINE]` del log (el mismo texto que hoy), inserta la fila (los errores se registran, nunca se lanzan dentro del engine) y avisa al oyente con el evento guardado.
  - `onEngineEvent(fn)`: un oyente, puesto en `index.ts` para emitir por WS.
  - `listEngineEvents({ broker?, before?, limit })`: la más reciente primero, `limit` 1–200 (50 por defecto), `before` = el id de un evento para páginas anteriores.
  - `pruneEngineEvents()`: borra los eventos de más de 30 días; al arrancar y cada hora.
- `engine.ts`: su `log()` llama a `recordEngineEvent`, con la dirección de la entrada cuando se sabe. Acciones: `open`, `place`, `fill`, `cancel`, `close`, `done`, `skip`, `reject`, `fail` (un cierre o cancelación que el EA rechazó).
- `routes/engine.ts`: `GET /engine/events?broker=&before=&limit=` (validado, 400); `PUT /engine/settings` guarda un evento `settings` ("on, DEMO+FTMO, From 23:00, Target 2R, spread saving on").
- WS: `engine_event` con el evento, a todos los clientes (como `entry_groups`).

## frontend
- `features/engine/useEngineEvents.ts`: carga la primera página, añade arriba los mensajes `engine_event` (filtrados por la cuenta elegida), `loadOlder()` con `before` = el último id.
- `features/engine/EngineLog.tsx`: una `Section` "Log" bajo los ajustes, con un `Select` de cuenta (All + las cuentas) en sus acciones; `Table` en escritorio (hora · cuenta · par · acción · detalle), tarjetas en el móvil (patrón tabla/tarjeta); la acción como `Badge` (verde open/place/fill, rojo reject/fail, dorado skip, gris cancel/close/done/settings); el par en verde si es compra y en rojo si es venta; `Button` "Load older" cuando la última página vino llena; `EmptyState` "No engine actions yet"; `Loading` mientras carga la primera página.

## Flujo de datos
engine → `recordEngineEvent` → `engine_events` + WS `engine_event` → `useEngineEvents` → `EngineLog`.

## Riesgos
- Una ráfaga de señales saltadas (muchos pares a la vez) es una ráfaga de inserciones y mensajes WS: unas pocas por cierre M5, poco.
- Las horas se guardan en UTC y se muestran en hora de Madrid.

## Maqueta
https://claude.ai/artifact/RG6whoUVJ5XLDFhES3xWQu — aprobada el 2026-12-06.
- Escritorio · Desk › Engine con la sección Log bajo los ajustes: filtro de cuenta, tabla, Load older.
- Móvil · el log en tarjetas.
- Escritorio · sin acciones aún.

Colores: el par en verde si es compra y en rojo si es venta (como en el diario); la etiqueta de la acción en verde (open, place, fill), rojo (reject, fail), dorado (skip), gris (cancel, close, done, settings).
