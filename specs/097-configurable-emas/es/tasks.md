# 097 — EMAs configurables y recálculo de la watchlist · Tareas

Cada tarea es un commit convencional. El proyecto debe compilar tras cada tarea. Tareas de capas distintas nunca comparten commit. Orden de despliegue: backend (con db) y después frontend.

- [x] 1. [db] Añadir los seis periodos de EMA a `strategy_settings` y `periods` a `watchlist_days` (días existentes `pre-096`) · **Verificar:** `prisma generate` + build + migración aplicada en una copia local, `prisma migrate diff` vacío tras el despliegue · **Est:** 0,5 SP
- [x] 2. [backend] Store de periodos y reglas puras que reciben los periodos (replay, estado D1, pasos en vivo, backfill), calentamiento según el periodo lento, leyenda con los periodos · **Verificar:** vitest (mismos resultados con los periodos por defecto; otro par de H1/M5/D1 los cambia) + build · **Est:** 3 SP
- [x] 3. [backend] Los ajustes aceptan y validan los seis periodos; un cambio actualiza el store y reconstruye los pares en vivo · **Verificar:** vitest (ruta: 400 con rápida ≥ lenta y fuera de 2–500; mezcla) + build · **Est:** 1,5 SP
- [x] 4. [backend] Recálculo: todos los días en memoria, una transacción que sustituye, cancelación ante un cambio más nuevo, reanudación al arrancar si la clave no coincide, estado en `GET /strategies` · **Verificar:** vitest (un fallo no escribe nada; la clave distinta lo lanza) + build + ejecución local contra la BD de producción por el túnel con flags apagados (anotando el tiempo) · **Est:** 3 SP
- [ ] 5. [frontend] Sección EMAs en Strategy settings (confirmación, valor rechazado, progreso), etiquetas y leyenda con los periodos, recarga de Stats tras un recálculo — como la maqueta · **Verificar:** lint + build + vitest + prueba local en el stack de desarrollo · **Est:** 2,5 SP
- [ ] 6. [infra] Push de `master` (backend primero, frontend tras su despliegue) y validar en producción: el primer arranque recalcula los días guardados (cambian las Stats; NZDCAD 09-12-2026 sin la señal de las 05:30); cambiar H1 a 20/48 y volver, mirando progreso, leyenda, columnas y Stats · **Verificar:** manual (validación del usuario) · **Est:** 0,5 SP
- [ ] 7. [specs] Anotar Est vs Real en `verification.md` (ambos idiomas), marcar la spec cerrada y archivarla en `archive/2026-12/` · **Verificar:** manual · **Est:** 0,25 SP

**Estimación total**: 11,25 SP
