# 107 — Filtro de distancia entre medias de Swing · Diseño

## Enfoque
Dos ajustes nuevos de estrategia en pips, `emaGapMin` y `emaGapMax` (null = sin límite), guardados con el resto de ajustes de la estrategia y leídos solo por Swing. En cada cruce de entrada las reglas de swing miden la distancia entre medias del tramo desde el cruce anterior y descartan la señal cuando queda fuera de los límites. Un cambio sigue el camino del resto de ajustes de swing: guardar, recalcular todos los pares, avisar del avance, recargar.

## Por capa

### db
- `strategy_settings."emaGapMin"` y `"emaGapMax"`, `DOUBLE PRECISION`, anulables. Migración escrita a mano `20261214090000_swing_ema_gap`; las filas existentes toman null, así que nada cambia al desplegar.

### backend
- `strategies/account-settings.ts` · `strategies/store.ts`: `StrategySettingsValue` gana `emaGapMin` y `emaGapMax` (`number | null`), por defecto null.
- `routes/strategies.ts`: el `PUT` de ajustes lee los dos cuando llegan (null, o un número mayor que 0 y hasta 500 con un decimal como mucho, si no 400; si la clave falta se conserva el guardado, null quita el límite) y rechaza un Max menor que Min tras mezclar con los valores guardados. Los dos entran en `SWING_REPLAY_KEYS`.
- `swing/swing-rules.ts`: `SwingSettings` gana `gapMin` y `gapMax` (`number | null`); `replaySwing` recibe el tamaño de pip del par. `emaGap(fast, slow, from, i, direction)` devuelve la mayor distancia en el lado contrario a la operación sobre las velas `from … i − 1`, en precio; la comprobación de entrada la divide por el pip y descarta la señal fuera de los límites, antes de calcular el stop. Una señal descartada no abre nada y el siguiente cruce se evalúa como siempre.
- `swing/swing-store.ts`: `getSwingSettings` lee los dos; `computePair` pasa el tamaño de pip del `getPipSize` que ya existe (`indicators/pip-size.ts`: 0,01 en los pares con JPY, 0,0001 en el resto). `swingKey` añade `·gap <min>-<max>` solo cuando alguno tiene valor, de modo que las filas de hoy siguen casando y el despliegue no lanza ningún recálculo.
- `strategies/catalog.ts`: una línea de leyenda después de la señal: "EMA gap: 1 to 20 pips between the H1 EMAs before the cross", "at least 1 pip", "at most 20 pips", o ninguna línea con los dos vacíos.
- Tests: `swing-rules.test.ts` (la distancia medida en el lado contrario a la operación, una señal bajo Min descartada y el siguiente cruce tomado, una señal sobre Max descartada, los dos a null dejan las operaciones igual), `routes/strategies.test.ts` (lectura con null y con 0 rechazado, Max menor que Min rechazado, recálculo al cambiar, líneas de leyenda), `swing-store.test.ts` (la clave con y sin límites).

### frontend
- `lib/useStrategies.ts`: `StrategySettings.emaGapMin` y `emaGapMax` (`number | null`).
- `features/strategies/EmaGapSection.tsx` (nuevo, solo Swing): una sección **EMA gap** después de las medias con dos `Row`, Min y Max, cada una un `NumberInput` con la unidad "pips", que se confirma al salir del campo como los periodos de las medias; un campo vacío (placeholder "none") es sin límite y vaciarlo lo quita; un `Hint` explica la medida, y un hint de error lo sustituye cuando Max es menor que Min o un valor está fuera de rango. Un cambio válido pasa por el diálogo de confirmación del panel con el texto del recálculo de swing.
- `StrategySettingsPanel.tsx` la pinta con Swing; day trading no.
- La leyenda viene del backend: sin cambio en el frontend.

## Flujo de datos
Panel de ajustes → `PUT /strategies/swing/settings` → guardado → recálculo de swing (mensaje WS `strategies` con el avance) → `swing_trades_updated` → la watchlist y Stats recargan. Sin cambios en el EA ni en su contrato.

## Maqueta
https://claude.ai/artifact/8LC3j9D4V8fE7kXBxF6mkH — aprobada el 2026-12-13.
- Desktop · EMA gap empty (default)
- Desktop · Min 1, Max 20
- Desktop · Max below Min
- Desktop · confirm
- Mobile · settings
- Mobile · confirm

## Alternativas
- **Opciones fijas en un `Select`** (None, 1, 2, 3, 5 …) en vez de números libres: sin validación y sin teclear, pero aún no se sabe el valor bueno y el operador querrá probar intermedios. Números libres, con la validación de arriba.
- **Filtrar después del replay** (quitar operaciones guardadas por su distancia): más barato, pero incorrecto, porque una señal descartada deja el par libre para su siguiente cruce y las operaciones posteriores cambian.

## Riesgos
- Unos umbrales elegidos sobre el mismo histórico con el que se juzgan favorecen el resultado: el hint y las Stats son la única defensa del operador. Esperado y aceptado.
- El mismo valor en pips significa cosas distintas según el par (fuera de alcance: ATR).
- Un recálculo dura alrededor de un minuto y las tablas muestran el filtro anterior hasta que termina, como con el resto de ajustes.
