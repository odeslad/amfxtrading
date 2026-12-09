# 097 — EMAs configurables y recálculo de la watchlist

> Estado: **cerrada**
> Épica: [strategies](../../../../epics/strategies/es/concept.md), specs candidatas 2 y 3 (parte de EMAs)

## Contexto
La estrategia de day trading lee tres pares de EMAs fijos en código: D1 50/200 (estado D1, spec 095), H1 24/48 (tendencia y zona) y M5 12/24 (señal). La épica decidió que son ajustes de la estrategia, y que un cambio de ajustes recalcula la watchlist como un backtest, para que sus Stats muestren la estrategia con los valores en uso. Desde la spec 096 los días guardados mezclan además dos reglas de toque; un recálculo las iguala.

## Capas afectadas
- db · backend · frontend

## Historias de usuario
- Como operador, quiero fijar la EMA rápida y lenta de D1, H1 y M5 en los ajustes de la estrategia, para probar otros periodos sin tocar código.
- Como operador, quiero que la watchlist y sus Stats se recalculen con los nuevos periodos, para comparar ajustes como un backtest.

## Criterios de aceptación
- CA 1. CUANDO abro Strategy settings ENTONCES veo la EMA rápida y lenta de D1, H1 y M5, con los valores de hoy por defecto (50/200, 24/48, 12/24).
- CA 2. CUANDO guardo un periodo rápido igual o mayor que su lento, o fuera de 2–500 ENTONCES se rechaza con un mensaje.
- CA 3. CUANDO guardo periodos nuevos (tras la confirmación que el panel ya pide) ENTONCES la watchlist en vivo, el detalle de señales, el motor y el estado D1 los usan desde el siguiente cierre de M5.
- CA 4. CUANDO cambian los periodos ENTONCES los días guardados de la watchlist se recalculan con ellos, hasta donde lleguen las velas de M5, y las Stats los siguen; mientras dura, el panel muestra que hay un recálculo en marcha.
- CA 5. CUANDO el recálculo falla a medias ENTONCES los días guardados anteriores quedan como estaban.
- CA 6. CUANDO solo cambian los TPs ENTONCES no hay recálculo (el TP se aplica al leer).
- CA 7. CUANDO la leyenda y las notas de la watchlist del gráfico muestran las EMAs ENTONCES muestran los periodos en uso.

## Fuera de alcance
- Tipo de EMA (SMA) u otros indicadores.
- EMAs por variante (las EMAs son de la estrategia).
- Engine Stats de operaciones ya hechas: conservan lo operado.
