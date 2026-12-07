# 084 — Quitar las configs de los stats de la watchlist

> Estado: **cerrada**
> Deshace las configuraciones guardadas de [076-watchlist-day-r-stats](../../../../specs/076-watchlist-day-r-stats/es/requirements.md).

## Contexto
Watchlist › Stats permite guardar con nombre un juego de filtros (broker, From, Target, rango). El trader no las va a usar y quiere quitarlas, de la pantalla a la base de datos.

## Capas afectadas
- frontend · backend · db

## Criterios de aceptación
- AC 1. CUANDO abro Watchlist › Stats ENTONCES no hay lista Config ni botón Save as; los filtros (rango, broker, From, Target) y las gráficas funcionan como antes.
- AC 2. `GET`/`PUT /watchlist/stats-configs` dejan de existir.
- AC 3. Se borra la tabla `watchlist_stats_configs`, con sus filas guardadas.

## Fuera de alcance
- Cualquier otro cambio en los stats de la watchlist.
