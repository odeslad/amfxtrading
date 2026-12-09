# Estrategias

> Documento de concepto, no spec técnica. Origen de las specs de *Specs candidatas*.

## Contexto
La watchlist (specs 073–076) y el engine (specs 077–087) siguen una misma lectura del mercado: una estrategia de day trading. La fase 1 (specs 092–094, cerradas) convirtió esa sección en una **estrategia** con **variantes**: engine y watchlist comparten los pares, From y Target de la variante y la pausa y el filtro de spread de la estrategia. Al revisarlo en producción, el usuario quiere los ajustes propios de la estrategia separados de sus variantes, sus medias configurables y una tendencia diaria que fije el take profit. El swing trading llega después como otra estrategia.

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

## Modelo
| Nivel | Contiene | Dónde |
|---|---|---|
| **Estrategia** (Day trading) | Reglas (código, leyenda) · EMA D1, H1, M5 · cuatro TP · pausa · filtro de spread | Código + servidor |
| **Variante** | Nombre · From (franja de trabajo) · pares | Servidor, varias por estrategia |
| **Engine por cuenta** | Variante · riesgo · spread saving · on/off | Servidor |

## Alcance por fases
- **Fase 1 — modelo de estrategias** (hecha: 092, 093, 094).
- **Fase 2 — ajustes de Day trading**: panel de ajustes de la estrategia, EMA configurables, estado D1, un TP por caso (a favor / en contra, normal / fuerte), watchlist recalculada al cambiar ajustes.
- **Fase 3 — Swing**: un tipo de estrategia nuevo (su propia ronda de épica).

## Specs candidatas
1. **[db + backend] Ajustes de Day trading y estado D1** — los ajustes de la estrategia ganan las EMA D1/H1/M5 y los cuatro TP; la variante pierde el Target; las señales llevan el estado D1; la watchlist y el engine toman el TP del caso de la señal.
2. **[backend] Watchlist recalculada con los ajustes** — un cambio de ajustes reconstruye los días guardados de la watchlist con las EMA nuevas (hasta donde llegue el histórico de M5); Stats y Engine Stats lo siguen.
3. **[frontend] Panel de ajustes de la estrategia** — panel propio junto al selector de estrategia (EMA, cuatro TP, pausa, spread); el panel de variantes se queda con nombre, From y pares; la leyenda muestra el estado D1 y las EMA en uso; primero la maqueta.
4. **Estrategia Swing** — por explorar.

## Decisiones
- Profundidad del recálculo: tras un cambio de ajustes el backtest de la watchlist llega hasta donde den las velas de M5 (unas 5 semanas con el objetivo de 10 000 velas); aceptado.
- Cada fila de la watchlist muestra el estado D1 de su par (alcista fuerte, alcista, bajista, bajista fuerte).
- Un cambio de ajustes pide confirmación antes de guardar: mueve a la vez todas las cuentas del engine y el backtest.

## Preguntas abiertas
- Reglas de Swing: tendencia, entrada, stop, salidas, temporalidades (W1 disponible).
