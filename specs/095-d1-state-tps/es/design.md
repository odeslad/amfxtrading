# 095 — Estado D1 y un TP por caso · Diseño

## Enfoque

El estado D1 es propiedad de un **par en un día**: se lee una vez por par al reproducir su día (última vela D1 cerrada, EMA 50 / 200 de D1) y se marca en cada señal de ese día. El **caso** (a favor/en contra × normal/fuerte) sale del sentido de la señal y ese estado. Los cuatro TP viven en los ajustes de la estrategia; quien calcula un resultado (la watchlist en el navegador, el engine en el servidor) busca el TP del caso de la señal en lugar del Target de la variante.

## Flujo de datos

```
velas D1 ─► d1StateOf(par, día) ─► la reproducción marca signal.d1State ─► filas WS / GET watchlist (row.d1State, daySignals[].direction + d1State)
                                                     │                        └─► navegador: withTarget(r, mfeR, tpOf(ajustes, caso))
                                                     ├─► watchlist_day_signals.direction + d1State ─► GET stats ─► Stats
                                                     └─► engine: targetPrice(..., tpOf(ajustes, caso)); la entrada registra el caso
Ajustes de GET /strategies: { pauseFrom, pauseTo, spreadRatio, spreadWindow, tpWithStrong, tpWithNormal, tpCounterNormal, tpCounterStrong, d1Fast: 50, d1Slow: 200 }
```

## Por capa

**db** (una migración)
- `strategy_settings`: `tpWithStrong`, `tpWithNormal`, `tpCounterNormal`, `tpCounterStrong` (`Float`, por defecto 0 = Off).
- `strategy_variants`: se borra `target`.
- `watchlist_day_signals`: `direction` (`buy`/`sell`) y `d1State` (`strong_bull`, `bull`, `bear`, `strong_bear`, null = desconocido), los dos opcionales.
- `engine_entries`: `tpCase` (texto opcional).

**backend**
- `watchlist/d1-state.ts`: `d1StateOf(velasD1, dayStart)` — cierre de la última vela D1 antes de `dayStart` frente a la EMA 50 / 200 de los cierres hasta ella (calentamiento de 400 velas; menos de 200 → null); `caseOf(direction, state)`; `tpOf(ajustes, caso)` (estado null → a favor, normal). `D1_FAST = 50` y `D1_SLOW = 200` fijos (configurables en la 096). Tests unitarios de cada uno.
- `watchlist.ts`: la reproducción del día carga las velas D1 una vez por par y día y marca `d1State`; las filas exponen `d1State` y `daySignals[].direction` / `d1State`; el detalle de señales recibe el caso de cada señal.
- `watchlist-store.ts` / `routes/watchlist-stats.ts`: guardan y devuelven `direction` y `d1State`.
- **Relleno** de los días guardados (CA 6), una vez al arrancar mientras alguna señal guardada no tenga `direction`: sentido = la tendencia EMA 24 / 48 de H1 en el cruce de la señal (las señales siempre van a su favor); `d1State` con las velas D1 de su día. Las señales sin velas se quedan en null (llevan el TP *a favor, normal*).
- Ajustes de la estrategia: leer y guardar los cuatro TP (opciones = `STATS_TARGETS`); el cuerpo de la variante pierde `target` (un cuerpo con `target` se sigue aceptando y se ignora, para que la página abierta durante el despliegue siga guardando).
- `engine.ts`: TP = `tpOf(ajustes de la estrategia, caseOf(señal))`; la entrada y su evento "open" llevan el caso. La composición de los ajustes de la cuenta pierde `target`.
- `engine-stats.ts`: cada operación devuelve `direction` / `d1State` de su señal de la lista para que el navegador aplique el mismo TP.

**frontend**
- `features/strategies/tpCase.ts`: `caseOf`, `tpOf`, etiquetas (`Strong bull`, …, nombres de caso) — espejo del backend, con tests.
- Watchlist (`rowFrom`), Stats (`statsMath.counted`), `SignalDetailPanel`, Engine Stats (`listROf`): el TP del caso de cada señal en lugar del Target de la variante.
- Fila de la watchlist: una columna **D1** (escritorio) y un chip en la tarjeta (móvil) con el estado, en verde / rojo, con tono más fuerte si es fuerte.
- `StrategySettingsPanel` (nuevo, `SidePanel`): se abre con un `IconButton` de engranaje junto al selector de estrategia; Sesión (pausa, filtro de spread), Take profit (cuatro selects, cada uno con el nombre de su caso y un ejemplo: "With, strong — buy in strong bullish"), Tendencia diaria (EMA 50 / 200, solo lectura, "editable en una spec posterior"). Cada cambio abre un `ConfirmDialog` ("Applies to every engine account and to the backtest") antes de guardar.
- `VariantsPanel`: se quitan la sección de ajustes de la estrategia y el select de Target; `variantText` = "nombre · From HH".
- `useStrategies`: tipo de ajustes con los cuatro TP; `Variant` sin `target`.

## Contrato y despliegue

Primero el backend (migración + backend en un push): la página abierta sigue enviando `target` en las variantes (se ignora) y calcula resultados con el Target de su variante hasta que el frontend se despliega minutos después. Sin cambios en el EA.

## Riesgos
- Histórico D1: un par con menos de 200 velas D1 no tiene estado (se muestra "—" y lleva *a favor, normal*). La sincronización guarda 10 000 velas D1 por defecto, así que solo un par recién activado podría quedarse así.
- Coste del relleno: una pasada por los días guardados al arrancar (velas H1 + D1 por par y día); queda en el log con su recuento.

## Maqueta

https://claude.ai/artifact/VDB9AMG81Pr6Yap2zeUXYD — artboards: 1 Watchlist con la columna D1 y la variante sin Target · 2 panel de ajustes de la estrategia (⚙) y su confirmación · 3 panel de variantes con nombre, From y pares · 4 móvil (tarjetas con el chip D1, panel de ajustes).
