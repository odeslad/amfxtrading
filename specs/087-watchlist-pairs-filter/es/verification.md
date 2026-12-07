# 087 — Filtro de pares de la watchlist · Verificación

| Tarea | Mecanismo | Comandos | Resultado | Est | Real |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/PairPicker src/features/engine src/dev` · `npm run build` · `npx vitest run` | ✅ limpio, build OK, 20 tests pasan; `EnginePairs` eliminado, Engine › Settings usa `PairPicker`; `pairsOnCount` en su propio archivo (regla react-refresh); visible en `/dev/ui` | 0,5 | 0,25 |
