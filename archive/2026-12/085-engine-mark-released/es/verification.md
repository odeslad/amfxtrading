# 085 — Marca del engine: gestionada o soltada · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ limpio; 390 tests pasan (el test de AC 9 comprueba `isEngineManaged` antes y después de un cambio a mano) | 1 | 0,5 |
| 2 | lint + build + vitest | `eslint` (journal, EngineMark) · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; engranaje redondeado (opción A) elegido por el usuario | 1 | 0,5 |
| 3 | manual (validación del usuario) | push `2631a8f` (backend), luego `b08cccd` (frontend); `/health` arriba, se sirve `index-BmJAj0VA.js` | ✅ el usuario confirma: engranaje redondeado azul si se gestiona, gris tras un cambio a mano | 0,25 | 0,25 |
| 4 | manual | cerrar y archivar | ✅ | 0,1 | 0,1 |

**Total**: Est 2,35 SP · Real 1,35 SP. Añadir un campo entre capas llevó la mitad de lo estimado.
