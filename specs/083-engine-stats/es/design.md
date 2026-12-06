# 083 — Stats del engine · Diseño

## backend
- `engine/engine-stats.ts`: `getEngineStats({ from, to, broker })`:
  - entradas del engine con ticket cuyo día de señal (`crossAt` en el reloj de las velas) cae en el rango, unidas a su fila cerrada de `trades` por `(broker, ticket)`;
  - por operación: `day`, `broker`, `symbol`, `direction`, `crossAt`, `ticket`, `r` = (cierre − apertura, con el signo de la dirección) / |precio de la señal − stop| redondeado a 2 decimales, `money` = beneficio + swap + comisión;
  - el resultado de la lista para la misma señal desde `watchlist_day_signals` (`r`, `mfeR`), para que el frontend aplique el Target de la cuenta;
  - `days`: los días cerrados de la watchlist del rango (como en sus stats), así un día sin operaciones también cuenta.
- `GET /engine/stats?from&to&broker` (validado como `/watchlist/stats`, 400) en `routes/engine.ts`.
- Las operaciones del engine aún abiertas, o cuya fila de `trades` no ha llegado, quedan fuera.

## frontend
- `EnginePage`: las pestañas pasan a Settings · Stats (`?tab=stats`).
- `features/engine/stats/EngineStats.tsx`: la disposición de los stats de la watchlist (barra de filtros: rango, cuenta, By day / By pair), reutilizando `StatsSummary`, `DayRChart`, `PairRChart` y `statsMath` donde encajen; fichas extra: operaciones, % aciertos, R medio/operación, dinero; una fila "List" con las mismas cifras y la diferencia.
- `useEngineStats(range, broker)`; el Target de cada cuenta sale de `/engine/settings`.

## Riesgos
- El R de la lista usa el Target actual de la cuenta; si el Target cambió dentro del rango la comparación es aproximada (se indica bajo las cifras).
- El dinero va en la moneda de cada cuenta; con "All" y monedas distintas la ficha de dinero se muestra por moneda.

## Maqueta
https://claude.ai/artifact/1EFMqytmHDQB6RCR8a5vMh — aprobada el 2026-12-06.
- Escritorio · Engine › Stats por día: filtros, fichas con el valor de la lista y la diferencia debajo, barras de R por día con la lista como marca (datos de ejemplo).
- Móvil · fichas a dos columnas, filtros en un panel.
- Escritorio · sin operaciones cerradas del engine.
