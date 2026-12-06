# 083 — Stats del engine

> Estado: **borrador**
> Sigue a [077-watchlist-engine-core](../../077-watchlist-engine-core/es/requirements.md) y [082-engine-account-settings](../../082-engine-account-settings/es/requirements.md); copia los stats de la watchlist de la [076](../../076-watchlist-day-r-stats/es/requirements.md).

## Contexto
La watchlist tiene stats de lo que habrían dado sus señales. El engine ya opera esas señales de verdad, pero nada muestra lo que realmente ha ganado. Esta spec añade los stats del engine a partir de sus operaciones cerradas, y los compara con lo que dio la lista para las mismas señales.

## Capas afectadas
- backend · frontend

## Historias de usuario
- Como trader, quiero ver el R y el dinero que hizo el engine por día y por par, para juzgarlo.
- Como trader, quiero compararlo con el R de la lista para las mismas señales, para ver cuánto cuestan el spread y el deslizamiento.

## Criterios de aceptación
- AC 1. CUANDO abro Desk › Engine › Stats ENTONCES veo las operaciones cerradas del engine en el rango elegido (por defecto los últimos 30 días) y la cuenta elegida (por defecto todas).
- AC 2. El resumen muestra: R total, operaciones, % de aciertos, R medio por operación, días positivos y negativos, mejor y peor día, y dinero (beneficio + swap + comisión).
- AC 3. "By day" muestra el R por día en barras; "By pair" el R por par, como en los stats de la watchlist.
- AC 4. El R de cada operación = su resultado en precio sobre el riesgo de la señal (precio de la señal al stop), así una entrada peor se ve como menos R.
- AC 5. Una línea "List" junto a cada cifra muestra el R que dio la lista para las mismas señales (con el Target de la cuenta), y la diferencia (engine − lista).
- AC 6. CUANDO no hay operaciones cerradas del engine en el rango ENTONCES un estado vacío lo dice.
- AC 7. En móvil los filtros se pliegan en un panel y las gráficas se apilan, como en los stats de la watchlist.

## Fuera de alcance
- Operaciones abiertas (las muestran las tablas en vivo y el log).
- Configuraciones de stats guardadas.
