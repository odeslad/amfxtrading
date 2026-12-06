# 078 — Sección Desk · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Solo frontend; se despliega cuando el usuario lo pida.

- [x] 1. [frontend] `DeskPage` con su lista lateral y lista/vuelta en el móvil, rutas `/desk/<apartado>`, direcciones antiguas redirigidas con sus opciones, menú principal Journal · Chart · Desk · Settings con `IconDesk` · **Verificar:** `npm run lint` + `npm run build` + prueba local (ancho de escritorio y de móvil): menú, cada apartado, botón atrás, recarga, `/watchlist?tab=stats`, `/schemas`, `/notebook` con sus opciones · **Est:** 2,5 SP
- [x] 2. [infra] Push de `master` (deploy del frontend) y **validar en producción**: el menú tiene cuatro entradas; Desk abre Watchlist en escritorio y la lista en el móvil; cada apartado funciona como antes; los marcadores antiguos llegan a Desk · **Verificar:** manual (validación del usuario) · **Est:** 0,25 SP
- [x] 3. [specs] Anotar Est vs Real en `verification.md` (los dos idiomas), cerrar la spec y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 3 SP
