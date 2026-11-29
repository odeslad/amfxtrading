# 066 — Editor enriquecido de la libreta · Verificación

| Tarea | Mecanismo | Resultado | Est | Real |
|---|---|---|---|---|
| 1 | vitest + lint/typecheck/test/build | ✅ | 0.75 SP | 0.25 SP |

## Tarea 1 — [backend] avance en texto normal
- `services/notebook-preview.ts`, usado por `listSummaries`; `notebook-preview.test.ts`, 6 tests ✅: marcas de bloque, énfasis y enlaces, escapes y entidades, nota plana antigua, saltos, longitud.
- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm test` ✅ (282 tests) · `npm run build` ✅. Una ejecución completa tuvo el fallo de tiempos conocido de `bridge/pipe-reader.test.ts` (ajeno, ver spec 065); la siguiente pasó entera.
