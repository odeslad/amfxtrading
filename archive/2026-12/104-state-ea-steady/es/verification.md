# 104 — Un EA de estado que mantiene el ritmo · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | compilación + revisión | `scripts/compile-ea.ps1` sobre una copia temporal (MetaEditor local) | ✅ | 0 errores, 0 avisos. Campos y orden del lote revisados frente a la v3.18: symbol, bid, ask, time, broker_offset y luego time/open/high/low de m5, m15, h1, h4, d1, w1, mismo redondeo. Velas leídas de MT4 una vez por segundo, estiradas con el bid entre medias, vela nueva cuando la hora del servidor pasa su duración (alineada con la anterior, así vale la alineación de D1/W1 de cualquier broker). Aviso de vueltas lentas añadido. ea/docs actualizado. | 2 | 1 |
| 2 | compilación | `scripts/compile-ea.ps1` sobre una copia temporal (MetaEditor local) | ✅ | 0 errores, 0 avisos. Cada `STATE_EVERY_S` una ronda escribe `account.json` y después un fichero de velas (100 barras) por vuelta, 90 vueltas; `history.json` al arrancar (exportación completa) y solo cuando cambia; se quitan `positions.json` y su escritura. Actualizados ea/docs y la nota de CLAUDE.md sobre `positions.json`. | 1 | 0,5 |
| 3 | compilación | `ea/scripts/compile-ea.ps1` sobre una copia temporal (MetaEditor local) | ✅ | 0 errores, 0 avisos. Línea `[PACE]` una vez por minuto: vueltas, hueco máximo, vuelta media/máxima, escritura al pipe más larga y fallidas. Contexto: tras desplegar la v3.19, `pipe_samples` de 11:12 a 11:26 UTC dio ~450 lotes, ~53 posiciones/min y `maxGapS` ~2 s (igual que antes), sin vueltas lentas; CPU del backend ~10 %, sin pérdidas en WS. | 0,5 | 0,25 |
| 4 | compilación | `ea/scripts/compile-ea.ps1` sobre una copia temporal (MetaEditor local) | ✅ | 0 errores, 0 avisos. `OnTimer` apaga el temporizador y repite `RefreshRates` + vuelta + `Sleep(100 − vuelta)` hasta `IsStopped()`. Base del cambio: `[PACE]` de solidary marquez 12:08–12:19: 384–455 vueltas/min, hueco máximo 1,3–7,3 s, vuelta media 0,3 ms, máxima ≤ 13 ms, escritura al pipe ≤ 10 ms, 0 fallos. | 0,75 | 0,25 |
| 5 | manual | `[PACE]` de la pestaña Expertos + psql de solo lectura por el túnel + comprobación del usuario | ✅ | Comprobación en calma superada el 2026-12-11: v3.21 cargada en todos los terminales sin cuelgues; `[PACE]` de solidary marquez 546–548 vueltas/min, hueco máximo 121–161 ms, escritura al pipe ≤ 13 ms, 0 fallos; `pipe_samples` de los 11 brokers 547–549 lotes y 57 posiciones/min, `maxGapS` 0,1–0,2 s (por la mañana: ~430, ~53, 2–4 s); el usuario confirma que la app y las velas en curso van bien. Pendiente: la próxima noticia. El usuario confirmó la validación en producción el 2026-12-19 («las dos están validadas»); la comprobación durante una noticia no se registró aparte. | 0,5 | 0,5 |
| 6 | manual | — | ✅ | Spec cerrada y archivada el 2026-12-19. El EA no se volvió a compilar: `ea/` no ha cambiado desde la v3.21 que corren los terminales. | 0,25 | 0,25 |

## Est vs Real

**Total:** 5 SP estimados, 2,75 SP reales (tareas 1–4: 4,25 frente a 2; las tareas 5 y 6 se toman por su estimación, su esfuerzo no se midió).

**Calibración:** los cambios del EA fueron menores de lo estimado una vez que `[PACE]` enseñó dónde se iba el tiempo.
