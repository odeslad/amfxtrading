# 071 — Alertas: aviso en pantalla y borrado con Supr · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build + /dev/ui | `npx eslint` (alertNotices, AlertNotices, AppLayout, ChartPage, UiCatalogPage) · `npm run build` | ✅ build · ✅ producción (tarea 3) | Lint limpio, build OK. Almacén con `useSyncExternalStore`; ChartPage aplica un enlace nuevo durante el render (sin setState en un efecto) y luego limpia la URL. Aviso en el catálogo `/dev/ui` (botón Alert notice) | 2 / 0.75 |
| 2 | build | `npx eslint` (ChartSlot, LightweightChart) · `npm run build` | ✅ build · ✅ producción (tarea 3) | Lint limpio, build OK. Supr/Retroceso fuera de campos borra la alerta seleccionada (no con el gráfico bloqueado) con "Alert deleted"; un dibujo seleccionado suelta ahora la alerta seleccionada con `setOnSelectionChange`, así una tecla nunca borra los dos | 1 / 0.5 |
| 3 | manual | push `master` (frontend) | ✅ | Validado por el usuario en producción: avisos con Close/View en escritorio, ninguno en móvil, Supr borra la alerta seleccionada, seleccionar un dibujo suelta la alerta, un gráfico bloqueado no borra nada | 0.5 / 0.5 |
| 4 | manual | cierre + archivo | ✅ | Est vs Real registrado, estado cerrado, movida a `archive/2026-12/` | 0.25 / 0.25 |

**Total**: Est 3.75 SP · Real 2 SP. Calibración: las funciones pequeñas de frontend sobre piezas existentes (mensajes WS, selección, Toaster) salen en torno a la mitad de lo estimado.

**Desviaciones**: tres arreglos del overlay fuera de las tareas, encontrados al validar (etiquetas de alerta borrosas y luego ocultas): `8c1f3c2` overlay dibujado a la densidad de píxeles de la pantalla, `e5b0068` etiquetas colocadas en píxeles CSS, `22ed2e6` overlay ajustado al tamaño CSS del gráfico. Además `572ccbe`: los grupos de entradas y la visibilidad se recargan tras reconectar el WS (faltaba la estrella en escritorio), ajeno a esta spec.
