# 101 — Medir el bloqueo con noticias · Diseño

## Enfoque
Un contador pequeño en memoria cuenta lo que pasa cada minuto. El monitor del servidor (spec 051) ya se despierta cada minuto para guardar su muestra, así que guarda las cifras del contador en el mismo paso. No se envía nada a las páginas y no cambia nada de lo que reciben.

Cómo distinguen las cifras cada parte:
- **Se atascó el EA:** el pipe de un broker tiene un silencio largo mientras el retraso del event loop del backend sigue bajo.
- **Se atascó el backend:** el retraso del event loop es alto (más o menos lo que dura el silencio), y todos los brokers muestran el mismo silencio.
- **La página se quedó atrás:** los pipes y el backend van bien, pero se descartaron mensajes a la página o se cortó su conexión.

## db
- `server_samples` gana cinco columnas que admiten null:
  - `backendCpu` (real, % de un núcleo);
  - `loopMeanMs` (real);
  - `loopMaxMs` (real);
  - `wsSkipped` (int);
  - `wsCut` (smallint).
- Tabla nueva `pipe_samples` (`time`, `broker`, `ticks`, `positions`, `account`, `maxGapS`), con clave primaria `(time, broker)`. Se guarda 7 días, como `server_samples`, y se poda con ellas.
- Los dos cambios van en una migración escrita a mano.

## backend
- **`services/load-meter.ts` (nuevo, contadores puros):**
  - `notePipe(broker, kind, now)` cuenta un mensaje del pipe (`ticks`, `positions` o `account`) y guarda el hueco más largo entre dos mensajes de ese broker.
  - `noteWsDrop(kind)` cuenta un mensaje descartado o una conexión cortada.
  - `takeMinute(now)` devuelve las cifras del minuto y las pone a cero. Un broker que no envió nada en todo el minuto informa de su silencio hasta ahora (`now` menos su último mensaje), así que un silencio completo se ve.
- **`bridge/pipe-reader.ts`:** cada línea leída llama a `notePipe`. Los huecos se miden donde el backend lee el pipe. Por eso el retraso del event loop se guarda al lado.
- **`ws/ws.ts`:**
  - Un descarte o un corte llama a `noteWsDrop`.
  - Cada cliente escribe como mucho una línea por minuto: `[WS] <ISO> user N skipped (buffer X KB)` o `cut`.
  - Las líneas de conexión y desconexión llevan la hora ISO.
- **`services/server-monitor.ts`:**
  - `process.cpuUsage()` da el CPU del backend en el minuto, en % de un núcleo.
  - `perf_hooks.monitorEventLoopDelay({ resolution: 20 })` da el retraso medio y máximo en ms, y se pone a cero cada minuto.
  - `saveMinute` escribe esas cifras y las del contador en `server_samples`, y las filas por broker en `pipe_samples`.
  - Esto solo funciona con `FEATURE_SERVER_MONITOR` encendido, como hoy, así que un backend local no escribe nada.

## Coste
Unos contadores por mensaje y un temporizador de histograma cada 20 ms: muy por debajo del 1 % de un núcleo. Por minuto, un insert más de unas 12 filas como mucho.

## Lectura
Tras una noticia, Claude lee los minutos de alrededor por el túnel (solo lectura) e informa de qué parte se atascó.

## Archivos
- db: `prisma/schema.prisma`, migración `…_load_meter`.
- backend: `services/load-meter.ts` (+ test), `bridge/pipe-reader.ts`, `ws/ws.ts`, `services/server-monitor.ts` (+ test).

## Contrato
El contrato EA ↔ backend y los mensajes WS no cambian.
