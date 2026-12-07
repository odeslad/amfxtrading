# 087 — Filtro de pares de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/PairPicker src/features/engine src/dev` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; `EnginePairs` eliminado, Engine › Settings usa `PairPicker`; `pairsOnCount` en su propio archivo (regla react-refresh); visible en `/dev/ui` | 0,5 | 0,25 |
| 2 | lint + build + vitest; prueba local | `eslint src/features/watchlist` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; el usuario no lo vio en local, se comprueba en producción (tarea 3) | 1,5 | 0,5 |
| 3 | lint + build + vitest | `eslint src/features/watchlist` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; añadida a petición del usuario tras la tarea 2 | 0,5 | 0,25 |
