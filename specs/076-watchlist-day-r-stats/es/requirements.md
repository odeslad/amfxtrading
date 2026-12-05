# 076 — Watchlist: estadísticas del Day R

> Estado: **borrador**
> Sigue a: [073 — Watchlist](../../073-watchlist/es/requirements.md) · [075 — Watchlist: vista partida, día de la lista y entrada activa](../../075-watchlist-split-day-active/es/requirements.md)

## Contexto
La watchlist (073, 075) muestra el Day R de cada par para un día, en vivo o reconstruido para un día pasado. El trader quiere ver cómo habría ido una configuración elegida (broker, hora From, Target) a lo largo de muchos días, como un gráfico de barras del Day R, sin abrir cada día uno a uno. Reconstruir cada día al momento tarda unos 6 s por día, así que el resultado de cada día debe guardarse al cerrar el día.

## Capas afectadas
- db (el resultado guardado de cada día cerrado)
- backend (guardar cada día al cierre, un relleno único de los días pasados, el endpoint de stats)
- frontend (pestaña Stats en la sección watchlist, gráfico, configuración, resumen)

## Historias de usuario
- Como trader, quiero un gráfico de barras del Day R en un rango de fechas para la configuración que elija, para juzgar si gana dinero.
- Como trader, quiero guardar configuraciones con nombre, para compararlas otra vez sin montarlas cada vez.
- Como trader, quiero un resumen corto bajo el gráfico, para leer el resultado en números.

## Criterios de aceptación
- CA 1. CUANDO abro la sección watchlist ENTONCES hay una pestaña "Stats" junto a la lista.
- CA 2. CUANDO abro Stats ENTONCES elijo una configuración: rango de fechas (por defecto los últimos 30 días), broker, hora From y Target, los mismos filtros que la lista.
- CA 3. CUANDO hay una configuración elegida ENTONCES un gráfico de barras muestra una barra por día con el Total Day R de ese día (la suma de los pares que pasan los filtros), verde sobre cero y roja bajo cero, con la fecha y el valor al pasar el ratón.
- CA 4. CUANDO cambio el gráfico a "Por par" ENTONCES muestra una barra por par con su Day R sumado en el rango, ordenadas de mejor a peor.
- CA 5. CUANDO se muestra el gráfico ENTONCES un resumen muestra: R total, R medio por día, días positivos, días negativos, mejor día y peor día.
- CA 6. CUANDO guardo una configuración con nombre ENTONCES se guarda para mi usuario y puedo elegirla, renombrarla o borrarla después.
- CA 7. CUANDO cierra un día (23:00 Madrid) ENTONCES se guarda el resultado de cada señal de ese día, para que el gráfico de cualquier rango cargue en menos de un segundo.
- CA 8. CUANDO se despliega ENTONCES los días pasados con velas se rellenan una vez con las mismas reglas que la lista.
- CA 9. CUANDO un día del rango no tiene datos guardados (fin de semana, sin velas) ENTONCES no tiene barra y no cuenta en el resumen.
- CA 10. CUANDO estoy en móvil ENTONCES el gráfico ocupa el ancho de la pantalla y el resumen va debajo.

## Fuera de alcance
- El día de hoy en vivo en el gráfico (solo días cerrados).
- Comparar dos configuraciones en un mismo gráfico.
- Exportar los datos.
