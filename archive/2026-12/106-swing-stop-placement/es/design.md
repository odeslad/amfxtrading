# 106 — Colocación del stop de Swing y MAE · Diseño

## Enfoque
Un ajuste nuevo de estrategia, `stopPlacement` (`candle` | `ema`), guardado con el resto de ajustes de la estrategia y leído solo por Swing. Las reglas de swing lo reciben y colocan el stop con la regla de hoy o en el valor de la media rápida H1 en el mismo valle. Un cambio sigue el camino que ya usan las medias y los TP: guardar, recalcular todos los pares, avisar del avance, recargar.

Cada operación swing gana además su MAE, seguido vela a vela con la función que ya usa day trading (`trackAdverse`): un nuevo mejor precio congela el peor visto antes de él.

## Por capa

### db
- `strategy_settings."stopPlacement" TEXT NOT NULL DEFAULT 'candle'` (`StrategySettings.stopPlacement`). Migración escrita a mano `20261213120000_swing_stop_placement`; las filas existentes toman el valor por defecto.
- `swing_trades."maeR" DOUBLE PRECISION NOT NULL DEFAULT 0` (`SwingTrade.maeR`), en la misma migración; lo rellena el recálculo que lanza el despliegue.

### backend
- `strategies/account-settings.ts` · `strategies/store.ts`: `StrategySettingsValue` gana `stopPlacement`; por defecto `candle` en las dos estrategias.
- `routes/strategies.ts`: el `PUT` de ajustes valida `stopPlacement` (`candle` o `ema`, si no 400; si falta se conserva el guardado, para que un frontend anterior siga funcionando). `stopPlacement` entra en `SWING_REPLAY_KEYS`: cambiarlo lanza el recálculo de swing. En day trading el valor se guarda y nunca se lee.
- `watchlist/watchlist-rules.ts`: la búsqueda del valle de `signalStop` pasa a una función propia (`stopValley`, el índice del último valle o pico de la media rápida, con el respaldo de hoy). `signalStop` conserva su resultado al céntimo; day trading no se toca.
- `swing/swing-rules.ts`: `SwingSettings` gana `stop`. Con `candle` llama a `signalStop` como hoy; con `ema` el stop es el valor de la media rápida en `stopValley`. Se mantiene la comprobación que descarta una señal cuyo stop no queda más allá del cierre. Cada vela de una operación abierta pasa por `trackAdverse`; `maeR` es ese precio adverso en R, cero o negativo, con dos decimales.
- `swing/swing.ts`: `withLive` pasa `maeR` tal como está guardado. Se mueve en cada cierre de H1, no en cada tick: un tick que marque un nuevo mejor precio necesitaría el peor precio desde la última vela, que no se guarda.
- `swing/swing-store.ts`: `getSwingSettings` lo lee; `swingKey` gana la colocación (`…·candle`), de modo que las filas guardadas hoy dejan de casar y el primer arranque tras el despliegue recalcula todos los pares una vez, lo que rellena el MAE.
- `strategies/catalog.ts`: la línea del stop en la leyenda de Swing nombra la colocación en uso.
- Tests: `swing-rules.test.ts` (stop EMA en el valle, respaldo sin giro, señal descartada, `candle` sin cambios, MAE antes del MFE), `watchlist-rules.test.ts` (mismos stops que antes del refactor), `routes/strategies.test.ts` (validación, recálculo al cambiar).

### frontend
- `lib/useStrategies.ts`: `StrategySettings.stopPlacement`.
- `features/strategies/StrategySettingsPanel.tsx`: con Swing, una sección **Stop** entre las medias y el take profit: una `Row` "Placement" con un `Segmented` (Candle | EMA) y un `Hint` que describe la opción elegida. Un cambio pasa por el diálogo de confirmación del panel con el texto del recálculo de swing, como las medias y los TP. Day trading no pinta la sección.
- `features/swing`: `SwingTrade.maeR`; una columna **MAE** al final de las dos tablas, un campo en las tarjetas de móvil y una fila en el panel de detalle después del MFE (`maeText` en `swingFormat.ts`).
- La leyenda viene del backend: sin cambio en el frontend.

## Flujo de datos
Panel de ajustes → `PUT /strategies/swing/settings` → guardado → recálculo de swing (mensaje WS `strategies` con el avance, como hoy) → `swing_trades_updated` → la watchlist y Stats recargan. Sin cambios en el EA ni en su contrato.

## Maqueta
https://claude.ai/artifact/Sz4edkrTehsrS8rnUhUh9o — aprobada el 2026-12-13.
- Desktop · Stop on Candle (default)
- Desktop · Stop on EMA, recomputing
- Desktop · confirm
- Mobile · settings
- Mobile · confirm
- Desktop · tables and detail with MAE
- Mobile · cards with MAE

## Alternativas
- **Por variante** en vez de por estrategia: las dos colocaciones lado a lado en Stats, pero las operaciones swing se guardan una vez por par, no por variante. Descartada con el usuario (fuera de alcance).
- **Un `Select`** en vez del `Segmented`: igual que las filas de TP, pero dos opciones se leen mejor una junto a otra y dejan sitio para la explicación debajo.

## Riesgos
- El stop EMA queda más cerca de la entrada: más operaciones salen por stop y la R por pip es mayor. Es lo esperado; para eso es el ajuste.
- Un refactor erróneo de `signalStop` movería los stops de day trading: cubierto por un test que compara los stops de antes y después sobre las mismas velas.
- El despliegue recalcula todas las operaciones swing una vez (alrededor de un minuto); hasta que termina el MAE muestra 0.
- El recálculo dura alrededor de un minuto y las tablas muestran la colocación anterior hasta que termina, como con un cambio de medias.
