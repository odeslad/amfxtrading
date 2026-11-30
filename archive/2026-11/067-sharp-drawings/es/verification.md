# 067 — Dibujos nítidos · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | Chrome sin ventana + tiempo de repintado + eslint + build | ✅ | 1 SP | 0.75 SP |
| 2 | Chrome sin ventana + eslint + build + revisión del usuario en local | ✅ | 1 SP | 0.75 SP |
| 3 | manual (validación del usuario) | ✅ | 0.5 SP | 0.25 SP |
| 4 | manual | ✅ | 0.25 SP | 0.25 SP |

## Tarea 1 — [frontend] lienzo a la resolución de la pantalla
- `DrawingManager` antiguo y nuevo sobre un gráfico real a 1×, 1,5× y 3×: mismo tamaño CSS (700×450), mapa de bits 700×450 / 1050×675 / 2100×1350, mismo rectángulo tras seleccionar y arrastrar, mismas zonas de clic; tiradores, etiquetas, texto, marcador, símbolo y Fibonacci en su sitio ✅.
- 500 repintados: antiguo 205 / 302 / 207 ms, nuevo 172 / 240 / 230 ms (sin ventana ni GPU): sin coste apreciable ✅.
- eslint ✅ · build ✅.
- 🕐 Cambio de escala o zoom en vivo, regla y texto nuevo: en la revisión en local de la tarea 2.

## Tarea 2 — [frontend] trazos nítidos
- Chrome sin ventana con el código real a 1×, 1,5× y 3×: seleccionar y arrastrar igual que antes; capturas a 1× y 1,5× como la maqueta ✅. eslint ✅ · build ✅.
- Revisión del usuario en local ✅: un píxel menos que la primera versión (opción A).
- 🕐 Cambio de zoom o escala en vivo, regla, texto nuevo y móvil: en la validación en producción.

## Tarea 3 — [infra] validación en producción
- Despliegue del frontend correcto. El usuario dio un visto bueno general en producción (2026-11-30) ✅, sin resultado punto por punto del zoom en vivo, la regla, el texto nuevo y el móvil.

## Cierre
- Build del frontend ✅. Total: estimado 2.75 SP, real 2 SP. Calibración: el trabajo de lienzo con el banco de pruebas sin ventana lleva unas tres cuartas partes de lo estimado.
- **Desviación**: opción A en lugar de un píxel más, tras la revisión del usuario.
- Fuera de la spec, en commits propios: selector de color cortado en Settings; dibujos corridos al cargarse dos veces las velas antiguas.
