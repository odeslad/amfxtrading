# 067 — Dibujos nítidos · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Orden de despliegue: solo frontend.

- [ ] 1. [frontend] Lienzo de dibujos a la resolución real de la pantalla, siguiendo los cambios de escala y zoom; mismos tamaños y zonas de clic · **Verificar:** Chrome sin ventana al 100 %, 150 % y 3× (tamaños, selección, arrastre, texto, regla, Fibonacci, cambio de escala) + tiempo de repintado antes/después + eslint + build · **Est:** 1 SP
- [ ] 2. [frontend] Líneas de tendencia, rectángulos y líneas de Fibonacci en píxeles enteros, un píxel real más gruesas, patrón de las líneas de precio, relleno al 12 % · **Verificar:** comprobación de píxeles en Chrome sin ventana contra la maqueta + eslint + build + revisión del usuario en local · **Est:** 1 SP
- [ ] 3. [infra] Subir `master` (frontend cuando el usuario lo pida) y **validar en producción**: gráfico con líneas de tendencia, rectángulos y un Fibonacci en escritorio y móvil; dibujar, seleccionar, arrastrar, redimensionar y borrar; continuo, discontinuo y punteado; cambiar el zoom del navegador · **Verificar:** manual (validación del usuario) · **Est:** 0.5 SP
- [ ] 4. [specs] Anotar Est vs Real en `verification.md` (dos idiomas), marcar la spec cerrada y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 2.75 SP
