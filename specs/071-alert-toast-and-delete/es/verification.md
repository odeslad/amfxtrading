# 071 — Alertas: aviso en pantalla y borrado con Supr · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est / Real |
|---|---|---|---|---|---|
| 1 | build + /dev/ui | `npx eslint` (alertNotices, AlertNotices, AppLayout, ChartPage, UiCatalogPage) · `npm run build` | ✅ build · 🕐 visual (tarea 3) | Lint limpio, build OK. Almacén con `useSyncExternalStore`; ChartPage aplica un enlace nuevo durante el render (sin setState en un efecto) y luego limpia la URL. Aviso en el catálogo `/dev/ui` (botón Alert notice) | 2 / 0.75 |
| 2 | build | `npx eslint` (ChartSlot, LightweightChart) · `npm run build` | ✅ build · 🕐 manual (tarea 3) | Lint limpio, build OK. Supr/Retroceso fuera de campos borra la alerta seleccionada (no con el gráfico bloqueado) con "Alert deleted"; un dibujo seleccionado suelta ahora la alerta seleccionada con `setOnSelectionChange`, así una tecla nunca borra los dos | 1 / 0.5 |
