# 089 — Los split layouts muestran la plantilla de medias · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint` (panel del gráfico, ChartPage, settings) · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; columna en Settings con nombre + etiqueta de origen (`templateFor` / `sourceOf`), el panel del gráfico añade el nombre por lado (`templateFor` pasado desde `ChartPage`, estable) | 1 | 0,25 |
