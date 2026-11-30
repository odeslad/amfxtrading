# 067 — Dibujos nítidos · Diseño

## Enfoque
- **Lienzo a la resolución de la pantalla**: el lienzo pasa a tener `ancho × devicePixelRatio` píxeles reales y mantiene su tamaño CSS; el contexto se escala con esa proporción, así que todas las coordenadas, tiradores, etiquetas y zonas de clic siguen en píxeles CSS.
- `paneRect` y `redraw` usan el tamaño CSS, ya no `canvas.width` / `height`.
- **Píxeles enteros**: las líneas de tendencia y los rectángulos se trazan en píxeles reales. Grosor `max(1, floor(grosor × proporción))`, el mismo que las líneas de precio (opción A). Los tramos horizontales y verticales se redondean a píxeles enteros, desplazados medio píxel si el grosor es impar (lo que hace la librería del gráfico). Las líneas inclinadas conservan sus extremos exactos.
- **Patrón**: el de la librería, relativo al grosor real: discontinuo `2×/2×`, punteado `1×/1×`. Los cuatro bordes de un rectángulo son cuatro tramos, así las esquinas se ven siempre igual.
- **Relleno**: del 8 % al 12 %.
- **Cambio de escala**: un aviso de `matchMedia` sobre la proporción, además del `ResizeObserver` que ya existe, redimensiona el lienzo y repinta.

## Alternativas
- Primitivas de la librería del gráfico en lugar del lienzo: nítidas de serie, pero obligan a reescribir todo el pintado, el arrastre y la selección. Descartada.
- `image-rendering` de CSS: no recupera la resolución perdida. Descartada.

## Archivos
- `features/chart/pixelSnap.ts` (nuevo): grosor real, patrón y redondeo; funciones puras.
- `features/chart/DrawingTools.ts`: tamaño, `redraw`, `paneRect`, `paintLine`, `paintRect`.
- `features/chart/LightweightChart.tsx`: tamaño del lienzo de dibujos y cambio de escala.

## Riesgos
- Lo que leyera `canvas.width` como tamaño CSS: solo `paneRect` y `redraw`.
- Cuatro veces más píxeles que borrar en cada repintado (hasta nueve en móvil); el lienzo solo se repinta por eventos (spec 042). Se mide en la tarea.
- El patrón discontinuo queda más corto que el 4/4 de hoy: acordado en la maqueta.
- Fibonacci usa el mismo código de grosor y patrón que las líneas, así que sus líneas cambian igual; las etiquetas de precio no.

## Maqueta
https://claude.ai/artifact/9JRim8e3rYJ4Hiz28f34HC — artboards `Main` (hoy), `A`, `B`, `B16`, `MobileToday`, `MobileA`, `MobileB`. Elegida primero: `B`; en la revisión en local quedó muy gruesa. **Aprobado: `A` y `MobileA`** (grosor de las líneas de precio, relleno al 12 %).
