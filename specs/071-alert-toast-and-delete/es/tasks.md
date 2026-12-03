# 071 — Alertas: aviso en pantalla y borrado con Supr · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Solo frontend: sin deploy de backend.

- [x] 1. [frontend] `lib/alertNotices.ts` + `shared/ui/AlertNotices` (en el catálogo `/dev/ui`); AppLayout añade un aviso con `alert` / `ema_alert` en escritorio; View abre `/chart?…` y ChartPage aplica los parámetros de la URL que cambian con el gráfico abierto · **Verificar:** `npm run build` + `/dev/ui` contra la maqueta · **Est:** 2 SP
- [ ] 2. [frontend] Supr / Retroceso borra la alerta seleccionada (no en un gráfico bloqueado ni dentro de un campo) con "Alert deleted"; seleccionar un dibujo deselecciona la alerta · **Verificar:** `npm run build` · **Est:** 1 SP
- [ ] 3. [infra] Push de `master` (frontend) y **validar en producción**: una alerta de precio y una de cruce disparadas muestran su aviso en cualquier pantalla en escritorio, se quedan hasta cerrarlas, View abre su gráfico (también desde el propio gráfico); en móvil no hay aviso; Supr borra la alerta seleccionada con "Alert deleted"; con una alerta seleccionada, pinchar un dibujo y pulsar Supr borra solo el dibujo; un gráfico bloqueado no borra nada · **Verificar:** manual (validación del usuario) · **Est:** 0.5 SP
- [ ] 4. [specs] Registrar Est vs Real en `verification.md` (ambos idiomas), cerrar la spec y archivarla en `archive/YYYY-MM/` · **Verificar:** manual · **Est:** 0.25 SP

**Estimación total**: 3.75 SP
