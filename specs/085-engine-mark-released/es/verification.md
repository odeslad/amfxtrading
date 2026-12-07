# 085 — Marca del engine: gestionada o soltada · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ limpio; 390 tests pasan (el test de AC 9 comprueba `isEngineManaged` antes y después de un cambio a mano) | 1 | 0,5 |
| 2 | lint + build + vitest | `eslint` (journal, EngineMark) · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; engranaje redondeado (opción A) elegido por el usuario | 1 | 0,5 |
