# 101 — Medir el bloqueo con noticias · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: db + backend en un solo push (deploy del backend solo).

- [x] 1. [db] `server_samples` gana `backendCpu`, `loopMeanMs`, `loopMaxMs`, `wsSkipped`, `wsCut` (admiten null); tabla nueva `pipe_samples` (`time`, `broker`, `ticks`, `positions`, `account`, `maxGapS`, PK `(time, broker)`); una migración escrita a mano · **Verificar:** `prisma generate` + build + `prisma migrate diff` contra producción por el túnel muestra exactamente la migración · **Est:** 0,5 SP
- [x] 2. [backend] `services/load-meter.ts` (mensajes y hueco más largo por broker, descartes y cortes WS, `takeMinute`); `pipe-reader` y `ws` lo alimentan; descarte/corte WS registrado con hora, como mucho una vez por cliente y minuto; líneas de conexión/desconexión con hora · **Verificar:** vitest (huecos entre minutos, un broker callado informa de su silencio, los contadores vuelven a cero; log WS limitado) + lint + build · **Est:** 1,5 SP
- [x] 3. [backend] El monitor del servidor guarda cada minuto el CPU del backend (`process.cpuUsage`), el retraso medio/máximo del event loop (`monitorEventLoopDelay`), los descartes WS y las filas del pipe por broker; `pipe_samples` se poda a los 7 días · **Verificar:** vitest (saveMinute escribe ambas, poda) + lint + build · **Est:** 1 SP
- [ ] 4. [infra] Push de `master` (deploy del backend solo) y validación en producción: filas en `server_samples` (columnas nuevas rellenas) y en `pipe_samples` cada minuto para cada broker vivo; en la próxima noticia el usuario apunta el bloqueo y Claude informa con los minutos guardados de qué parte se atascó · **Verificar:** manual (psql de solo lectura por el túnel + confirmación del usuario) · **Est:** 0,5 SP
- [ ] 5. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec como cerrada y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 3,75 SP
