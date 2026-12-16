# 110 — Sesiones guardadas de Backtest · Diseño

## Enfoque

Una sesión guardada es una fila por usuario que contiene la sesión entera como JSON, más unas pocas columnas para la lista. El frontend ya mantiene la sesión como datos planos (spec 109: el libro con su registro de deshacer, la configuración, los dibujos), así que guardar es enviar esos datos y reabrir es cargarlos de vuelta. El backend los almacena y valida solo lo que necesita para la lista y por seguridad; no ejecuta las reglas de las posiciones.

### Qué se guarda

| Parte | Contenido |
|---|---|
| Sitio | `broker`, `symbol`, `instant` |
| Configuración | paso, temporalidad de cada gráfico, si el segundo gráfico está abierto, spread del par |
| Libro | posiciones abiertas, órdenes pendientes, operaciones cerradas, empates y el registro de deshacer (spec 109) |
| Dibujos | los dibujos de la sesión por par y temporalidad |

El registro de deshacer va incluido, así que retroceder tras reabrir funciona como antes (AC 10). Cada entrada del registro guarda el estado anterior a un cambio, por lo que el registro crece con la sesión: el registro guardado conserva las 300 entradas más recientes. Retroceder más allá mueve la reproducción pero no deshace nada más, como hoy tras un cambio de fecha.

### Guardar

- **Save** (primera vez): `POST` con un nombre y los datos; la página conserva el id devuelto y desde entonces es una sesión guardada.
- **Guardado automático**: con una sesión guardada abierta, cualquier cambio de los datos se envía 1,5 s después del último cambio (`PUT`, la sesión entera). Un guardado en curso no se solapa: el siguiente espera.
- **Estado** en la libreta: guardado (con la hora), guardando, fallido. Un fallo se reintenta con el siguiente cambio o con Retry; la página sigue trabajando desde memoria (AC 4).
- **Al salir** con un guardado en espera: la página lo envía al momento cuando la pestaña se oculta o se cierra.
- **Dos dispositivos** en la misma sesión: gana el último guardado. Aceptado; la lista muestra cuándo se guardó.

### Reabrir

Abrir una sesión carga sus datos, pone broker, par y gráficos, arranca la reproducción en su instante y entrega el libro y los dibujos a la página. Los gráficos se montan de nuevo como con una fecha nueva. Si el broker o el par no está en la lista visible del usuario, la fila se muestra deshabilitada con el motivo (AC 12).

### Sesión nueva, Reset y cambios de fecha

- **New session**: olvida el id guardado y vacía la página; la fila guardada no se toca (AC 14).
- **Otra fecha, Random, broker o par** en una sesión guardada: la misma fila lo sigue, con sus operaciones cerradas (AC 15). Su nombre no cambia.
- **Reset**: vacía el libro; el guardado automático lo almacena vacío (AC 16).

## Flujo de datos

```
BacktestPage (libro, configuración, dibujos)
   │  Save / guardado automático (con espera)   Abrir
   ▼                                              ▲
POST /backtest-sessions · PUT /backtest-sessions/:id · GET /backtest-sessions/:id
   ▼                                              ▲
backtest_sessions (una fila por sesión, datos como JSON)
```

Sin mensajes de WebSocket y sin intervención del EA. El contrato EA ↔ backend no cambia.

## Cambios por capa

### db

Modelo nuevo `BacktestSession` → tabla `backtest_sessions`:

| Columna | Tipo | Notas |
|---|---|---|
| `id` | serial | |
| `userId` | int | FK a `users` |
| `name` | text | único por usuario |
| `broker`, `symbol` | text | para la lista |
| `instant` | int | segundos, como los tiempos de las velas |
| `closedCount` | int | para la lista |
| `totalR` | double | para la lista |
| `data` | jsonb | configuración, libro y dibujos |
| `createdAt`, `updatedAt` | timestamp | lista ordenada por `updatedAt` descendente |

Migración escrita a mano, como las demás. Índice por `userId`.

### backend

Router nuevo `routes/backtest-sessions.ts` (+ test), tras `requireAuth`, con todas las consultas filtradas por usuario:

| Ruta | Hace |
|---|---|
| `GET /backtest-sessions` | La lista sin `data` |
| `GET /backtest-sessions/:id` | Una sesión con `data` |
| `POST /backtest-sessions` | Crear: `name` + sesión; 409 si el nombre existe |
| `PUT /backtest-sessions/:id` | Sustituir la sesión (guardado automático) |
| `PATCH /backtest-sessions/:id` | Renombrar; 409 si el nombre existe |
| `DELETE /backtest-sessions/:id` | Borrar |

- Validación: nombre de 1 a 60 caracteres; `broker` conocido; `symbol` e `instant` bien formados; `data` un objeto con las listas del libro como arrays. `closedCount` y `totalR` los calcula el backend a partir de las operaciones cerradas de `data`.
- Límites: 100 sesiones por usuario; un cuerpo de 2 MB como máximo en este router: el parser JSON global de `app.ts` (100 kB) deja esta ruta al parser propio del router, y las demás rutas conservan su límite. Por encima del límite: 413 con un mensaje claro.
- `docs/architecture.md`: el router y el modelo nuevos.

### frontend

Nuevo en `features/backtest/`:

| Archivo | Propósito |
|---|---|
| `backtestSessions.ts` + test | Forma de los datos guardados, construirlos desde la página y leerlos de vuelta; registro recortado a 300 |
| `useBacktestSession.ts` | El id y el nombre guardados, guardar, guardado automático con su estado, abrir, nueva |
| `BacktestSessionsPanel.tsx` + css | La lista: abrir, renombrar, borrar, estado vacío, New session |
| `BacktestSaveDialog.tsx` | El nombre, para Save y para Rename |

Modificados:

| Archivo | Cambio |
|---|---|
| `BacktestNotebook.tsx` | La franja de sesión: nombre, estado, Save / Sessions / New / Retry |
| `BacktestPage.tsx` | Construye y aplica los datos guardados; confirmaciones (trabajo sin guardar, borrado) |
| `useBacktestPositions.ts` | `load(book)` para colocar un libro guardado |

Reutilizado de `shared/ui`: `SidePanel`, `ConfirmDialog`, `TextInput`, `Button`, `IconButton`, `StatusDot`, `Hint`, `EmptyState`. Sin dependencias nuevas.

### docs

`.claude/CLAUDE.md`: la sección de Backtest menciona las sesiones guardadas; el recuento de routers y la lista de modelos ganan los nuevos.

## Maqueta

https://claude.ai/artifact/TExcSHwnxgDRA1TAs9KgNn

| Lienzo | Muestra |
|---|---|
| 1 · Session not saved — Save offered | La franja de sesión en la libreta con Save y Sessions |
| 2 · Save — name of the session | El diálogo del nombre con el nombre propuesto |
| 3 · Saved session — saves itself | Nombre, «All changes saved» y Sessions / New |
| 4 · A save failed | El fallo y Retry |
| 5 · Sessions list | La lista con la sesión abierta marcada y una que no se puede abrir |
| 6 · Sessions list — empty | El estado vacío |
| 7 · Delete confirmation | La confirmación |
| 8 · Opening another session with unsaved work | La pregunta |

Solo escritorio, como la sección. Los gráficos y la barra son los de la spec 109; solo son nuevos el panel de la libreta y los diálogos.

## Riesgos

- **Tamaño de los datos**: el registro de deshacer repite el estado. Recortado a 300 entradas y limitado a 2 MB; una sesión larga con muchos dibujos queda muy por debajo.
- **Cambios de formato futuros**: `data` lleva un número de versión; una sesión guardada con una versión anterior que no se pueda leer se muestra como no abrible en vez de romper la página.
- **Tráfico del guardado automático**: una petición por pausa al avanzar con posiciones abiertas. Cuerpos pequeños, de una en una.
- **Gana el último guardado** entre dos dispositivos.
- **Las velas cambian**: una sesión reabierta tras una sincronización de velas puede mostrar velas algo distintas; las posiciones ya resueltas conservan su resultado.

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Tablas para posiciones, operaciones y dibujos | Muchas tablas y rutas para datos que siempre se leen y escriben enteros |
| Guardar solo con un botón | Se pierde el trabajo desde el último guardado; el operador tiene que acordarse |
| Guardar sin el registro de deshacer | Al reabrir no se podría retroceder y repetir un tramo (AC 10) |
| Guardar las sesiones en `localStorage` | No se comparten entre dispositivos y se pierden con los datos del navegador |
