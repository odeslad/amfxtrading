# 071 — Alertas: aviso en pantalla y borrado con Supr · Diseño

## Enfoque
Solo frontend. Los mensajes WS `alert` (`broker`, `symbol`, `price`, `direction`) y `ema_alert` (`broker`, `symbol`, `timeframe`, `direction`) ya llegan solo a su dueño y ya traen lo que muestra el aviso; AppLayout ya los escucha para el sonido. Una pieza compartida nueva dibuja avisos persistentes con acciones; el gráfico ya selecciona las líneas de alerta y ya tiene la llamada de borrado, así que Supr solo necesita un manejador de tecla.

## Por capa

### frontend
- `lib/alertNotices.ts` (nuevo): un almacén pequeño como `lib/toast.ts` (`addAlertNotice`, `closeAlertNotice`, `subscribeAlertNotices`), sin temporizador; un aviso guarda su texto, su tipo (precio / cruce) y el gráfico de destino (`broker`, `symbol`, `timeframe?`).
- `shared/ui/AlertNotices/` (componente compartido nuevo, añadido al catálogo `/dev/ui`): pila abajo a la derecha, el más reciente arriba, cada uno con título, texto, Close y View, solo con variables del sistema de diseño (acento naranja arriba, `--surface2`, `--shadow-menu`, botones sm). Oculto con `max-width: 768px`.
- `app/layout/AppLayout.tsx`: con `alert` / `ema_alert`, además del sonido, añade un aviso si `matchMedia('(min-width: 769px)')` se cumple; pinta `<AlertNotices>` junto a `<Toaster>`. View navega a `/chart?broker=…&symbol=…[&timeframe=…]` y cierra el aviso.
- `features/chart/ChartPage.tsx`: hoy los parámetros de la URL solo se leen al montar; un efecto los aplica también cuando cambian con el gráfico abierto (gráfico izquierdo) y luego los limpia como hoy.
- `features/chart/ChartSlot.tsx`: un listener de `keydown` mientras hay una alerta seleccionada y el gráfico no está bloqueado: Supr (y Retroceso, como con los dibujos) fuera de un campo la borra con el `onDeleteAlert` existente, limpia la selección y muestra `addToast('Alert deleted')`.

## Flujo de datos
El backend dispara → WS `alert` / `ema_alert` al dueño → AppLayout: sonido + aviso (escritorio) → View → `/chart?…` → ChartPage elige broker / par / temporalidad.

## Maqueta
https://claude.ai/artifact/W3BfGE7PPb9iYYwSyNe18f — artboards: Alert notices · desktop (cualquier pantalla), Mobile · sin aviso, Chart · alerta seleccionada + Supr.

## Riesgos
- Los dibujos gestionan Supr por su cuenta (`DrawingTools.onKeyDown`). Pinchar una alerta ya deselecciona el dibujo, pero pinchar un dibujo con una alerta seleccionada deja la alerta seleccionada (el dibujo se queda el clic), así que una tecla borraría los dos. Arreglo en la tarea 2: `LightweightChart` limpia el nivel seleccionado cuando se selecciona un dibujo.
- Sin cambios en backend, BD ni EA; el contrato WS no cambia.
