# 102 — El «list» del engine es la watchlist

> Estado: **borrador**

## Contexto
La watchlist es la que manda: el engine solo hace lo que dice la watchlist, con la restricción del spread. Engine Stats (spec 083) enseña el resultado del engine junto a una cifra «list» que debería ser el resultado de la watchlist. No lo es. Hoy «list» se construye operación a operación: para cada operación del engine se busca la señal guardada de la watchlist de la misma hora y se suma; una operación cuya señal no se encuentra no suma nada. Así, un día que la watchlist cierra en +4R puede enseñar otro «list». El 2026-12-16, después de que un cambio de periodos de las medias recalculara los días guardados (spec 097), 141 de las 143 operaciones cerradas del engine en la cuenta demo no encontraron señal.

Aparte de eso, los propios días guardados pierden señales: un día se guarda a partir de la lista tal como está al cierre, y un par cuya tendencia de H1 giró durante el día ya no está en ella, así que todas sus señales de ese día quedan fuera. Repetidas, 27 de las primeras 151 operaciones del engine eran de señales así, entre ellas las ventas de USDJPY del 2026-12-08 a las 08:35 y a las 13:05.

## Capas afectadas
- backend
- frontend

## Historias de usuario
- Como operador, quiero que el «list» de Engine Stats sea la cifra de la watchlist para los mismos días y la misma cuenta, para que las dos pantallas nunca discrepen.
- Como operador, quiero que un día guardado contenga todas las señales que la watchlist dio ese día, para que la cifra de la propia watchlist esté completa.

## Criterios de aceptación

### «List» en Engine Stats
- AC 1. CUANDO Engine Stats enseña una cuenta y un rango de días ENTONCES cada cifra «list» (R total, porcentaje de aciertos, media por operación, días positivos y negativos, mejor y peor día, y las marcas por día de la gráfica) es la que dan las Stats de la watchlist para ese rango, ese broker y la variante que opera la cuenta (sus pares, su hora From, la pausa y los TP de la estrategia).
- AC 2. CUANDO la watchlist da +4R un día con la variante de una cuenta ENTONCES la marca «list» de ese día en Engine Stats para esa cuenta es +4R, opere lo que opere el engine.
- AC 3. CUANDO se elige «All» en las cuentas ENTONCES «list» es la suma de las cuentas del engine, cada una con su variante.
- AC 4. CUANDO una cuenta no tiene operaciones del engine en el rango pero la watchlist dio señales ENTONCES Engine Stats enseña las cifras de la lista y las del engine a cero, en vez del mensaje de vacío.
- AC 5. CUANDO cambian los periodos de las medias y se recalculan los días guardados ENTONCES «list» sigue a la watchlist recalculada, igual que las Stats de la watchlist.
- AC 6. CUANDO Engine Stats explica sus cifras ENTONCES la nota dice que «list» es el resultado de la watchlist para la variante de la cuenta, no el resultado de las mismas operaciones.

### Días guardados
- AC 7. CUANDO se guarda un día y un par dio señales ese día pero no está en la lista al cierre ENTONCES sus señales se guardan como las de cualquier otro par.
- AC 8. CUANDO un par sale de la lista con una señal todavía abierta ENTONCES esa señal conserva su resultado con las mismas reglas que la señal de un par que se queda (su stop sigue contando después de que el par haya salido).
- AC 9. CUANDO se abre la lista de un día pasado en la Watchlist ENTONCES muestra los mismos pares que hoy; solo cambian las señales guardadas.
- AC 10. CUANDO se despliega el arreglo ENTONCES todos los días guardados se recalculan una vez, sin que nadie lo pida, y las stats muestran el avance igual que tras un cambio de periodos de las medias.
- AC 11. CUANDO el recálculo falla o el backend se reinicia a medias ENTONCES los días guardados quedan como estaban y el recálculo empieza de nuevo.

## Fuera de alcance
- Conservar el histórico de la watchlist con los periodos de las medias en uso cada día: tras un cambio de periodos todo el histórico, y por tanto «list», es el de los periodos nuevos, aunque el engine operó los días anteriores con los antiguos.
- Casar cada operación del engine con su señal. La diferencia entre el engine y la lista se lee en los totales.
- Las señales que el engine operó en vivo y que una repetición posterior del día no da (encontradas al preparar esta spec; ver el diseño).
- La estrategia swing.
