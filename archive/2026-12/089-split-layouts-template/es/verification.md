# 089 — Los split layouts muestran la plantilla de medias · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint` (panel del gráfico, ChartPage, settings) · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; columna en Settings con nombre + etiqueta de origen (`templateFor` / `sourceOf`), el panel del gráfico añade el nombre por lado (`templateFor` pasado desde `ChartPage`, estable) | 1 | 0,25 |
| 2 | manual (validación del usuario) | push `99cf7a1`, deploy del frontend | ✅ usuario: "correcto" | 0,25 | 0,1 |
| 3 | manual | cerrar y archivar | ✅ | 0,1 | 0,1 |

**Total**: Est 1,35 SP · Real 0,45 SP. Calibración: una vista de solo lectura que reutiliza un hook existente es un cuarto de punto.
