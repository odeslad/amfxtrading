# 067 — Dibujos nítidos · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | Chrome sin ventana + tiempo de repintado + eslint + build | ✅ (cambio de escala 🕐) | 1 SP | 0.75 SP |

## Tarea 1 — [frontend] lienzo a la resolución de la pantalla
- `DrawingManager` antiguo y nuevo sobre un gráfico real a 1×, 1,5× y 3×: mismo tamaño CSS (700×450), mapa de bits 700×450 / 1050×675 / 2100×1350, mismo rectángulo tras seleccionar y arrastrar, mismas zonas de clic; tiradores, etiquetas, texto, marcador, símbolo y Fibonacci en su sitio ✅.
- 500 repintados: antiguo 205 / 302 / 207 ms, nuevo 172 / 240 / 230 ms (sin ventana ni GPU): sin coste apreciable ✅.
- eslint ✅ · build ✅.
- 🕐 Cambio de escala o zoom en vivo, regla y texto nuevo: en la revisión en local de la tarea 2.
