# 087 — Watchlist pairs filter · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/PairPicker src/features/engine src/dev` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; `EnginePairs` removed, Engine › Settings uses `PairPicker`; `pairsOnCount` in its own file (react-refresh rule); shown in `/dev/ui` | 0.5 | 0.25 |
| 2 | lint + build + vitest; local check | `eslint src/features/watchlist` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; the local check was not visible to the user, checked on production instead (task 3) | 1.5 | 0.5 |
| 3 | lint + build + vitest | `eslint src/features/watchlist` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; added on the user's request after task 2 | 0.5 | 0.25 |
| 4 | manual (user validation) | push `24c5a75`, `8da1e1c`; frontend deployed | ✅ validated by the user on production | 0.25 | 0.25 |
| 5 | manual | Est vs Actual, close, archive | ✅ | 0.1 | 0.1 |

**Total**: Est 2.85 SP · Actual 1.35 SP. Stats was added after task 2 at the user's request (task 3). Calibration: reusing a shared piece (PairPicker, FilterPanel) halves the estimate again.
