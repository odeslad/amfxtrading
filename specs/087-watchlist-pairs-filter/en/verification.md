# 087 — Watchlist pairs filter · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/shared/ui/PairPicker src/features/engine src/dev` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 20 tests pass; `EnginePairs` removed, Engine › Settings uses `PairPicker`; `pairsOnCount` in its own file (react-refresh rule); shown in `/dev/ui` | 0.5 | 0.25 |
