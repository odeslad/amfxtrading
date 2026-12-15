# 108 — Reproducción de velas · Diseño

## Enfoque

Una sección nueva solo de escritorio, `/backtest`, hecha únicamente en el frontend. Reutiliza el componente de gráfico de Charts (`LightweightChart`), que ya recibe sus velas como propiedad y no tiene alimentación en vivo propia, y le da una lista de velas cortada en el instante de la reproducción. El backend y la base de datos no cambian: `GET /candles` ya sirve velas anteriores y posteriores a un momento.

### El instante

- La reproducción tiene un **instante**, compartido por todos los gráficos. Siempre cae en un límite de la temporalidad de avance.
- Mostrar el instante `T` significa: toda vela que cerró en `T` o antes se ve, y una vela que seguía abierta en `T` se ve solo hasta `T`.
- Adelante mueve `T` al cierre de la siguiente vela de avance que exista; atrás lo mueve al cierre de la anterior. Como el movimiento sigue las velas guardadas, los fines de semana y los huecos se saltan sin reglas especiales.

### Qué muestra cada gráfico

| Temporalidad del gráfico | Velas |
|---|---|
| La misma que el avance | Sus velas guardadas que cerraron en `T` o antes |
| Menor que el avance | Sus velas guardadas que cerraron en `T` o antes (aparecen varias por paso) |
| Mayor que el avance | Sus velas guardadas que cerraron en `T` o antes, más una vela en curso construida con las velas de avance entre el inicio de su periodo y `T` |

La vela en curso se construye con las velas de la **temporalidad de avance**, no con M5. Así una sesión está disponible hasta donde llegue la temporalidad de avance: avanzando en H1 se puede usar todo el histórico de H1 aunque no haya M5.

Consecuencia para la siguiente spec: el SL y el TP se comprobarán con M5, así que solo se podrán abrir posiciones donde haya histórico de M5. Con el objetivo de sincronización por defecto (10 000 velas) M5 cubre unas siete semanas; Settings › Data permite subirlo a 50 000 (unos ocho meses).

### Fechas

- **Rango del histórico**: primera y última vela de la temporalidad de avance para el broker y el par, leídas con dos peticiones a `GET /candles` (`after=1&limit=1` y `limit=1`).
- **Fecha concreta**: `T` = esa fecha a la hora de inicio, movida al cierre de la primera vela de avance en ese momento o después. Si esa vela cae en otro día, la fecha no tiene velas y la barra lo indica (AC 8).
- **Fecha aleatoria**: un instante al azar dentro del rango; si cae en sábado o domingo se vuelve a sortear; se usa la fecha de la primera vela posterior, a la hora de inicio.
- La hora de inicio y el instante usan el mismo reloj que los gráficos (el desplazamiento fijo que el gráfico ya aplica a las horas de las velas).

### Carga de velas

- Cada gráfico carga las velas guardadas de su temporalidad anteriores a `T` (2 000, y las más antiguas al desplazar, como hace Charts).
- Por delante de `T`, la sección mantiene una reserva de velas de avance (y de cada temporalidad de gráfico menor que el avance), cargada con `after=` en bloques de 2 000 y repuesta antes de agotarse. Avanzar no espera a la red en uso normal.
- Las velas posteriores a `T` se quedan en memoria y nunca se pasan al gráfico, así que no se pueden ver desplazando ni haciendo zoom (AC 9).

## Cambios por capa

### frontend

Carpeta nueva `frontend/src/features/backtest/`:

| Archivo | Para qué |
|---|---|
| `BacktestPage.tsx` + `.module.css` | La sección: uno o dos gráficos y la barra; estado del split y su proporción |
| `BacktestBar.tsx` + `.module.css` | Broker, par, fecha, aleatoria, hora de inicio, avance, atrás y adelante, instante actual, aviso de error |
| `BacktestChart.tsx` + `.module.css` | Un hueco: botones de temporalidad, botón de medias móviles, botón de split y el gráfico, o su estado vacío |
| `useReplay.ts` | El instante: cargar una fecha, aleatoria, adelante, atrás, límites, flechas del teclado |
| `useReplayCandles.ts` | Carga y reserva velas por temporalidad y devuelve la lista que dibuja cada gráfico |
| `replayCandles.ts` | Funciones puras: inicio de periodo de una temporalidad, vela en curso, corte en el instante, fecha aleatoria |
| `replayCandles.test.ts` | Pruebas unitarias de las funciones puras (`vitest`, como el resto de pruebas del frontend) |

Archivos existentes que se tocan:

| Archivo | Cambio |
|---|---|
| `app/Router.tsx` | Ruta `/backtest` |
| `app/layout/AppLayout.tsx` | Entrada Backtest solo en el menú de escritorio |
| `shared/ui/icons.tsx` | Icono de la entrada |
| `features/chart/LightweightChart.tsx` | Solo si hace falta: mantener la vista quieta cuando se quitan las últimas velas (atrás). Ya la mantiene cuando se añaden. |
| `features/chart/ChartSlot.tsx` | Mover `parseCandles` y los tipos de vela a un archivo compartido para que Backtest los reutilice |

Se reutilizan tal cual: `LightweightChart` (sin posiciones, alertas, dibujos ni menú contextual), las plantillas de medias móviles (`averagesFor`), `IndicatorsPanel`, las listas de brokers y pares de Charts, y los controles de `shared/ui` (`Select`, `DateInput`, `Segmented`, `Button`, `IconButton`, `Hint`, `EmptyState`).

Se recuerda por dispositivo (`localStorage`, clave `backtest.setup`): broker, par, hora de inicio, temporalidad de avance, temporalidad de cada gráfico, split abierto o cerrado y su proporción.

### backend · db · ea · infra

Sin cambios. Sin dependencias nuevas.

## Maqueta

https://claude.ai/artifact/35a1kfg9RxHNKsGT7BSp7H

| Pantalla | Muestra |
|---|---|
| 1 · Replay — two charts, same instant | M5 y H1 lado a lado; adelante, atrás, avance y aleatoria funcionan en modo Play: la vela en curso de H1 crece al avanzar M5 |
| 2 · No date loaded + date without candles | El estado vacío de la sección y el error de la barra |
| 3 · One chart without history on that date | El gráfico derecho con su estado vacío mientras el izquierdo sigue funcionando |

Sin pantallas de móvil: la sección es solo de escritorio.

## Riesgos

- **Retroceder en el componente de gráfico**: `LightweightChart` se escribió para velas que solo se añaden. Quitar las últimas no debe mover la vista ni dejar medias móviles colgando. Se comprueba lo primero; si necesita un cambio, es pequeño y Charts debe comportarse exactamente igual que antes.
- **Gráfico en W1**: una semana no empieza en un múltiplo de la temporalidad, así que el inicio del periodo de una vela semanal en curso se toma de las velas W1 guardadas, no se calcula.
- **Reserva con avances grandes**: avanzando en D1 con un gráfico en M5 aparecen 288 velas por paso; la reserva de la temporalidad menor se repone en bloques de 2 000 (unos siete pasos), así que una ráfaga rápida de pulsaciones puede esperar a una petición. Aceptado.
- **Fecha aleatoria**: uniforme en el tiempo, así que un día posterior a un festivo es algo más probable. Aceptado.

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| Construir la vela en curso siempre con M5 | Más exacta dentro de la vela, pero limita toda sesión al histórico de M5 (semanas en vez de años) |
| Una ruta de backend que devuelva las velas "a fecha de" un instante, ya agregadas | Menos lógica en el frontend, pero una ida y vuelta por paso y una ruta nueva para algo que la actual ya sirve |
| Reutilizar `ChartSlot` con opciones para apagar las partes en vivo | `ChartSlot` está atado a ticks, posiciones, alertas y dibujos; un hueco propio y pequeño es más limpio que una docena de opciones |
