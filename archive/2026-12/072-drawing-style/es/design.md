# 072 — Estilo propio de líneas de tendencia y rectángulos · Diseño

## Enfoque
Cada línea de tendencia y cada rectángulo puede llevar su propio `color`, `width` y `style`. Los tres son opcionales: un valor que falta toma el de Settings › Display. Se guardan en el JSON del dibujo en `drawings.items`, así que el backend y la BD no cambian. El estilo se edita desde una opción nueva, "Style…", del menú contextual del gráfico, que abre un panel pequeño. En escritorio el panel flota junto al dibujo; en móvil es una hoja inferior. Cada cambio se aplica al momento y se guarda por el guardado de dibujos que ya existe.

## Frontend

### `DrawingTools.ts`
- `LineDrawing` / `RectDrawing` y `PersistedLine` / `PersistedRect` ganan `width?: number` y `style?: TrendlineStyle`. `color?` ya existe.
- `toPersisted` / `applyPersisted` guardan y leen los dos campos nuevos. Los dibujos antiguos no los tienen, así que siguen a Settings (CA 5).
- `paintLine` / `paintRect` toman cada valor como `propio ?? appearance`, campo a campo (CA 6). El relleno del rectángulo sigue al color resultante (CA 4).
- Métodos públicos nuevos:
  - `getDrawingStyle(id)` devuelve `{ kind: 'line' | 'rect', color?, width?, style? } | null`. Devuelve null para otros tipos.
  - `setDrawingStyle(id, patch)` pone o quita campos: `undefined` significa "seguir a Settings". Después redibuja y llama a `onChange`, así se ejecuta el guardado existente (CA 3, CA 7).
- El doble clic sigue rotando solo `color` (CA 8).

### `LightweightChart.tsx`
- `ChartContextRequest` gana `getDrawingStyle(id)` (el dibujo de "Style…": el que está bajo el puntero o, si no, el seleccionado; null para otros tipos).
- Gana también `setDrawingStyle(id, patch)`, que pasa al gestor de dibujos, igual que `deleteDrawing`.

### `chartMenu.ts`
- "Style…" encabeza la sección del dibujo cuando ese dibujo es una línea o un rectángulo y el gráfico no está bloqueado (CA 1, CA 9). Handler nuevo `onStyleDrawing(target)`.

### `DrawingStylePanel` (nuevo, `features/chart/`)
- Props: el dibujo, los valores de Settings, `onChange(patch)` y `onClose`.
- Hecho con `shared/ui`:
  - `Popover` en escritorio, anclado en el punto del menú.
  - El mismo `Popover` fijo abajo en móvil, como hoja inferior.
  - `ColorPicker` con la paleta de Settings.
  - `Segmented` para el grosor (1/2/3 px) y el estilo (Solid/Dashed/Dotted).
  - `LinkButton` "Reset to default".
  - `Button` Close.
- Un valor sin fijar muestra el de Settings seleccionado, con la nota "default (Settings)".
- El panel guarda su propia copia de los valores, así refleja cada clic al momento.
- `TRENDLINE_COLORS` / `TRENDLINE_WIDTHS` pasan de `ChartSettings.tsx` a un módulo compartido, para que Settings y el panel ofrezcan las mismas opciones.

### `ChartSlot.tsx`
- Guarda el dibujo abierto y pinta el panel. Se cierra con Close, Esc o un clic fuera, al borrar el dibujo y al cambiar de par o de temporalidad.

## Flujo de datos
Panel → `setDrawingStyle` (gestor) → redibujo + `onChange` → `handleDrawingsChange` → `PUT /drawings`. Es el mismo camino que mover un dibujo, así que el cambio llega a los demás dispositivos la próxima vez que carguen.

## Archivos
`DrawingTools.ts` · `LightweightChart.tsx` · `chartMenu.ts` · `ChartSlot.tsx` · `DrawingStylePanel.tsx` + `.module.css` (nuevos) · `ChartSettings.tsx` · nuevo `drawingStyle.ts` (paleta y grosores).

## BD / backend
Ninguno. `items` es JSON libre.

## Riesgos
- **Versiones mezcladas.** Un dispositivo con un build antiguo carga los dibujos con estilo y los pinta con Settings. Si guarda, su `toPersisted` pierde `width` y `style`. Solo dura hasta que ese dispositivo recargue tras el deploy.
- **Rotación de color.** El doble clic pone `color` en rojo o verde, o lo vuelve a dejar sin fijar. No toca el grosor ni el estilo.

## Maqueta
https://claude.ai/artifact/21CHwUCRhTFyzsAQYXNSh9 — aprobada.
- Escritorio · dibujo seleccionado + menú contextual ("Style…")
- Escritorio · panel de estilo (línea de tendencia y rectángulo)
- Móvil · estilo como hoja inferior
