# 113 — Dibujos que conservan su sitio al cruzar el fin de semana · Diseño

## Enfoque

Las dos conversiones entre posición de vela y hora salen de la clase `DrawingTools` y pasan a ser funciones puras en un módulo nuevo, donde se pueden probar sin canvas. Dentro de las velas cargadas funcionan como hoy. Por delante de la última vela dejan de usar la distancia entre las dos últimas velas y usan un **calendario de velas**: velas de la duración de la temporalidad, ninguna entre el sábado a las 00:00 y el lunes a las 00:00.

Sin dependencias, sin cambio en el backend, sin cambio en el formato guardado de los dibujos.

## Lo comprobado antes de diseñar

- **Dónde empieza y acaba la semana en las horas del gráfico.** Las horas de las velas del gráfico son las guardadas (reloj del broker tomado como UTC). En producción la semana guardada de FTMO empieza el lunes a las 00:00 (primera H1 del 9 de marzo de 2026) y las velas construidas para la spec 112 no tienen ninguna en sábado ni domingo en doce años. Así que el fin de semana es exactamente de sábado 00:00 a lunes 00:00 en esas horas, la misma regla que usa `isHiddenWeekendBar` para ocultar las velas de fin de semana.
- **Quién llama a las conversiones.** Solo `DrawingTools`: `setCandleIndex` (cada cambio de velas, dos veces en `LightweightChart.tsx`), `getPersisted` y `loadPersisted`. Charts y Backtest dibujan los dos con `LightweightChart`, así que un cambio cubre a ambos.

## Frontend

### `features/chart/barCalendar.ts` (nuevo, puro, con tests)

- `barSeconds(candles)` — la duración de una vela: la menor distancia positiva entre velas consecutivas de las últimas 200. Un fin de semana, un festivo u horas que faltan entre las dos últimas velas ya no la cambian. `null` con menos de dos velas.
- `tradingSeconds(time)` y `fromTradingSeconds(seconds)` — un reloj que se para de sábado 00:00 a lunes 00:00: cinco días de tiempo de mercado por semana. Una hora dentro de un fin de semana cuenta como su lunes a las 00:00.
- `positionToTime(candles, bar, position)` y `timeToPosition(candles, bar, time)` — los `logicalToTime` y `timeToLogical` de hoy, con una diferencia por delante de la última vela:
  - gráfico semanal (vela de 7 días o más): `última hora + velas × vela`, como hoy pero con la duración de vela de arriba;
  - cualquier otro: las velas por delante se cuentan en el reloj de mercado, así que la vela siguiente a la última del viernes es el lunes a las 00:00.
  - Dentro de las velas y antes de la primera: sin cambios.

Un punto *n* velas por delante de la última conserva así la misma posición cuando se añaden velas (CA 1), cuando la vela añadida es la primera del lunes (CA 2), y acaba sobre la vela *n* velas después si la semana abre el lunes a las 00:00 (CA 3).

### `features/chart/DrawingTools.ts`

- `logicalToTime` y `timeToLogical` llaman al módulo; los bucles de búsqueda salen de la clase.
- `setCandleIndex` calcula la duración de vela una vez para las velas nuevas; los dibujos se siguen convirtiendo a horas con las velas antiguas (y su duración de vela) y de vuelta con las nuevas.

Nada más cambia: el código de dibujo, el formato guardado, `LightweightChart`, Backtest.

## Maqueta

Ninguna: no cambia nada a la vista (ningún control, color ni texto). Acordado con el usuario al abrir la spec.

## Dibujos antiguos

Un dibujo guardado con un punto por delante de la última vela lleva una hora calculada con la cuenta antigua. Leído con el calendario puede caer a unas pocas velas de donde se veía (una hora dentro de un fin de semana queda en el lunes a las 00:00). Pasa una vez; guardado de nuevo, se mantiene. Sin migración.

## Archivos

| Capa | Archivo |
|---|---|
| frontend | `src/features/chart/barCalendar.ts` + test (nuevo) · `src/features/chart/DrawingTools.ts` |
| repo | `.claude/CLAUDE.md` (una línea en la sección de Backtest) |

## Riesgos

- **Un broker cuya semana no abra el lunes a las 00:00 de su reloj.** Un punto por delante quedaría desplazado esa diferencia, una vez por fin de semana cruzado. Todos los brokers conectados hoy usan ese reloj.
- **Charts.** El código es compartido y Charts no tiene test de dibujos en pantalla; la validación incluye dibujar una línea por delante en Charts y recargar.
- **Redondeo.** Las horas se redondean al segundo en cada conversión, como hoy; en un gráfico de 5 minutos es como mucho un tercio de uno por ciento de vela por paso y no se acumula en una dirección.
