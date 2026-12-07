# 085 — Marca del engine: gestionada o soltada · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ limpio; 390 tests pasan (el test de AC 9 comprueba `isEngineManaged` antes y después de un cambio a mano) | 1 | 0,5 |
