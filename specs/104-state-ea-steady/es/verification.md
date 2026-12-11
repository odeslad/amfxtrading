# 104 — Un EA de estado que mantiene el ritmo · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | compilación + revisión | `scripts/compile-ea.ps1` sobre una copia temporal (MetaEditor local) | ✅ | 0 errores, 0 avisos. Campos y orden del lote revisados frente a la v3.18: symbol, bid, ask, time, broker_offset y luego time/open/high/low de m5, m15, h1, h4, d1, w1, mismo redondeo. Velas leídas de MT4 una vez por segundo, estiradas con el bid entre medias, vela nueva cuando la hora del servidor pasa su duración (alineada con la anterior, así vale la alineación de D1/W1 de cualquier broker). Aviso de vueltas lentas añadido. ea/docs actualizado. | 2 | 1 |
