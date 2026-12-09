# 096 — Un toque de zona solo cuenta con M5 en contra · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Evidencia | Est | Real |
|---|---|---|---|---|---|---|
| 1 | vitest + build + reproducción local | `npm run lint`, `typecheck`, `build`, `npx vitest run`; reproducción del NZDCAD Darwinex del 09-12-2026 con las velas de producción (túnel de la BD) | ✅ | Pasan los 410 tests. El test nuevo "no rearma" falla sin el cambio. La reproducción solo conserva la señal de las 00:15; la de las 05:30 desaparece. | 1 | 0,5 |
