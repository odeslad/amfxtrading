# 101 — Medir el bloqueo con noticias · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <producción> --to-schema-datamodel` | ✅ | La diferencia con producción es exactamente la migración: las cinco columnas que admiten null en `server_samples` y la tabla `pipe_samples` con su clave primaria. | 0,5 | 0,25 |
| 2 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 5 tests nuevos (447 en total): mensajes del pipe contados por tipo con el hueco más largo; los contadores vuelven a cero cada minuto y el hueco se arrastra entre minutos; un broker callado todo el minuto informa de su silencio (61 s); descartes y cortes WS contados y vueltos a cero; un cliente que descarta escribe como mucho una línea por minuto. `pipe-reader` alimenta el contador en cada línea leída; las líneas de descarte, corte, conexión y desconexión WS llevan la hora ISO. | 1,5 | 0,5 |
| 3 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 1 test nuevo (448 en total): `readBackendLoad` devuelve la CPU del backend, el retraso del event loop y el minuto del contador; `saveMinute` guarda la muestra con las cinco cifras nuevas y las filas del pipe en una transacción; la limpieza borra las dos tablas a los 7 días. | 1 | 0,5 |
| 4 | push + psql + registros | push `727bd2c` (deploy del backend solo), psql de solo lectura por el túnel, registros del EA de estado leídos en el VPS | ✅ | Desde las 16:39 UTC una fila de `server_samples` por minuto con las columnas nuevas (CPU del backend 8–12 % de un núcleo, bucle medio ~29 ms, máximo ≤ 72 ms, sin descartes WS) y una de `pipe_samples` por broker vivo (11). Incluso en calma los EA de estado envían ~280 lotes de ticks/min en vez de 600, 38–56 posiciones/cuentas en vez de 60, con silencios de 2–7 s. Los registros del EA de la noticia del 2026-12-09 a las 20:00 de Madrid no muestran ningún timeout de escritura ni reconexión del pipe: el backend leía el pipe; el EA de estado dejó de enviar. Desviación acordada con el usuario: se concluye con estos datos sin esperar a la siguiente noticia. | 0,5 | 0,5 |
| 5 | cierre | builds, documentos, `git mv` | ✅ | Spec cerrada y archivada. | 0,25 | 0,25 |

## Est vs Real

Total: est 3,75 SP · real 2 SP. El medidor fue más sencillo de lo estimado.

## Conclusión

El bloqueo está en el EA de estado, no en el backend ni en el navegador: su único temporizador hace todas las lecturas y el trabajo de ficheros de cada minuto, así que se retrasa y se queda callado. El arreglo es una spec nueva del EA. El medidor sigue encendido para comprobarlo.
