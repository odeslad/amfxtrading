# 087 — Filtro de pares de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/PairPicker src/features/engine src/dev` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; `EnginePairs` eliminado, Engine › Settings usa `PairPicker`; `pairsOnCount` en su propio archivo (regla react-refresh); visible en `/dev/ui` | 0,5 | 0,25 |
| 2 | lint + build + vitest; prueba local | `eslint src/features/watchlist` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; el usuario no lo vio en local, se comprueba en producción (tarea 3) | 1,5 | 0,5 |
| 3 | lint + build + vitest | `eslint src/features/watchlist` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; añadida a petición del usuario tras la tarea 2 | 0,5 | 0,25 |
| 4 | manual (validación del usuario) | push `24c5a75`, `8da1e1c`; frontend desplegado | ✅ validada por el usuario en producción | 0,25 | 0,25 |
| 5 | manual | Est vs Real, cierre, archivo | ✅ | 0,1 | 0,1 |

**Total**: Est 2,85 SP · Real 1,35 SP. Stats se añadió tras la tarea 2 a petición del usuario (tarea 3). Calibración: reutilizar piezas compartidas (PairPicker, FilterPanel) vuelve a dejar la estimación en la mitad.
