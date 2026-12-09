# Estrategias

> Documento de concepto, no spec técnica. Origen de las specs de *Specs candidatas*.

## Contexto
La watchlist (specs 073–076) y el engine (specs 077–087) siguen una misma lectura del mercado: una estrategia de day trading. La fase 1 (specs 092–094, cerradas) convirtió esa sección en una **estrategia** con **variantes**: engine y watchlist comparten los pares, From y Target de la variante y la pausa y el filtro de spread de la estrategia. Al revisarlo en producción, el usuario quiere los ajustes propios de la estrategia separados de sus variantes, sus medias configurables y una tendencia diaria que fije el take profit. El swing trading llega ahora como segunda estrategia, en D1 y H1.

## Visión
- **Una estrategia es una lectura del mercado**: el código fija sus **reglas** (cómo se leen las medias, la entrada, el stop, el fin del día); los **ajustes** de la estrategia eligen los números (qué medias, qué TP).
- **Tres niveles, cada uno en su sitio**:
  - **Ajustes de la estrategia** — panel propio, junto al selector de estrategia.
  - **Variante** — panel de variantes (lápiz): nombre, franja de trabajo y pares, nada más.
  - **Cuenta del engine** — on/off, variante, riesgo, spread saving.
- **El TP y el SL son de la estrategia**, no de la variante: la variante solo elige cuándo y qué operar.
- **La watchlist es el backtest del engine**: cambiar un ajuste de la estrategia recalcula la watchlist y sus Stats con los valores nuevos, como haría un backtest.
- **Todas las señales se operan; su TP depende de cómo va la señal respecto al estado D1**: a favor o en contratendencia, normal o fuerte — cuatro TP.

## Day trading: reglas (código) y ajustes
| Temporalidad | Regla (código) | Ajuste | Hoy |
|---|---|---|---|
| **D1** | Último día cerrado: cierre por encima de las dos EMA = **alcista fuerte**; solo por encima de la rápida = **alcista**; por debajo de la rápida (aunque esté por encima de la lenta) = **bajista**; por debajo de las dos = **bajista fuerte** | EMA rápida / lenta | 50 / 200 (nuevo) |
| **H1** | Tendencia y zona de entrada entre las dos EMA | EMA rápida / lenta | 24 / 48 |
| **M5** | Señal: las EMA se cruzan a favor de la tendencia H1 después de que el precio vuelva a tocar la zona | EMA rápida / lenta | 12 / 24 |
| **TP** | Según la señal frente al estado D1: **a favor, fuerte** (compra en alcista fuerte) · **a favor, normal** (compra en alcista) · **en contra, normal** (compra en bajista) · **en contra, fuerte** (compra en bajista fuerte); simétrico en ventas | Cuatro TP (R, u Off) | nuevo (sustituye al Target de la variante) |
| **SL** | El stop de la señal (1R) | — | como hoy |
| **Sesión** | Pausa; filtro de spread (solo engine); fin del día 23:00 Madrid | Pausa · filtro de spread | 22:45–01:00 · 2× / 10 min |

## Swing: reglas (código) y ajustes
| Temporalidad | Regla (código) | Ajuste | Por defecto |
|---|---|---|---|
| **D1** | Los mismos cuatro estados que en day trading. Compras solo en **alcista** o **alcista fuerte**, ventas solo en **bajista** o **bajista fuerte**; sin contratendencia | EMA rápida / lenta | 50 / 200 |
| **H1** | Entrada al cierre de la vela de H1 en la que la EMA rápida cruza la lenta a favor de la tendencia D1 (la misma mecánica que la señal M5 de day trading) | EMA rápida / lenta | 20 / 50 |
| **SL** | El mínimo junto al valle de la EMA rápida antes del cruce (máximo junto a su pico en ventas): el stop de day trading, en H1 | — | — |
| **TP** | Según el estado D1 en la entrada: **fuerte** o **normal** | Dos TP (R, u Off) | — |
| **Salida por EMA** | Un cierre de H1 al otro lado de la EMA lenta cierra la operación, una vez la operación lleva al menos **2 mínimos diarios crecientes desde la entrada** (máximos diarios decrecientes en ventas); antes solo salen el stop y el TP | — | — |
| **Señales** | Una operación por par: un cruce nuevo con una operación abierta se ignora | — | — |
| **Sesión** | Continua: sin pausa, sin From, sin fin del día; las operaciones siguen abiertas entre días y fines de semana. Filtro de spread (solo engine) | Filtro de spread | 2× / 10 min |

Una variante de swing solo tiene nombre y pares.

## Modelo
| Nivel | Contiene | Dónde |
|---|---|---|
| **Estrategia** (Day trading) | Reglas (código, leyenda) · EMA D1, H1, M5 · cuatro TP · pausa · filtro de spread | Código + servidor |
| **Estrategia** (Swing) | Reglas (código, leyenda) · EMA D1, H1 · dos TP · filtro de spread | Código + servidor |
| **Variante** | Nombre · pares · From (solo day trading) | Servidor, varias por estrategia |
| **Engine por cuenta** | Variante · riesgo · spread saving · on/off | Servidor |

## Alcance por fases
- **Fase 1 — modelo de estrategias** (hecha: 092, 093, 094).
- **Fase 2 — ajustes de Day trading** (hecha: 095, 096, 097, 098).
- **Fase 3 — Swing**: primero su watchlist y sus Stats (el backtest), después el engine operándola.

## Specs candidatas
1. **[db + backend] Ajustes de Day trading y estado D1** — los ajustes de la estrategia ganan las EMA D1/H1/M5 y los cuatro TP; la variante pierde el Target; las señales llevan el estado D1; la watchlist y el engine toman el TP del caso de la señal.
2. **[backend] Watchlist recalculada con los ajustes** — un cambio de ajustes reconstruye los días guardados de la watchlist con las EMA nuevas (hasta donde llegue el histórico de M5); Stats y Engine Stats lo siguen.
3. **[frontend] Panel de ajustes de la estrategia** — panel propio junto al selector de estrategia (EMA, cuatro TP, pausa, spread); el panel de variantes se queda con nombre, From y pares; la leyenda muestra el estado D1 y las EMA en uso; primero la maqueta.
4. **[db + backend] Estrategia Swing y su watchlist** — un segundo tipo de estrategia con sus ajustes (EMA D1/H1, dos TP, spread); el cruce de H1 con el filtro D1, su stop, sus TP y la salida por EMA tras dos mínimos diarios crecientes; señales guardadas y recalculadas como en day trading, hasta donde llegue el histórico de H1.
5. **[frontend] Swing en el desk** — el selector de estrategia llega a Swing: su watchlist, detalle de señales, Stats y panel de ajustes (sin pausa ni From); primero la maqueta.
6. **[backend] El engine opera Swing** — las cuentas con una variante de swing abren al cierre de H1, una operación por par, la mantienen entre días y la cierran por stop, TP o la salida por EMA; filtro de spread.

## Decisiones
- Profundidad del recálculo: tras un cambio de ajustes el backtest de la watchlist llega hasta donde den las velas de M5 (unas 5 semanas con el objetivo de 10 000 velas); aceptado.
- Cada fila de la watchlist muestra el estado D1 de su par (alcista fuerte, alcista, bajista, bajista fuerte).
- Un cambio de ajustes pide confirmación antes de guardar: mueve a la vez todas las cuentas del engine y el backtest.

- Swing (09-12-2026): la primera versión es la simple de arriba. Las zonas de control (máximos y mínimos relevantes, hasta dos) y las entradas en su rotura o retroceso se exploraron con el usuario y se dejaron aparte: la decisión depende de más cosas de las que hoy se pueden fijar como reglas.
- Una cuenta opera una estrategia a través de una variante; nunca day trading y swing a la vez.
- La watchlist de swing no tiene día de trading: sus Stats cuentan cada operación el día en que se cerró.

## Preguntas abiertas
- Ninguna por ahora.
