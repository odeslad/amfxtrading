# 096 — A zone touch counts only with M5 against · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | vitest + build + local replay | `npm run lint`, `typecheck`, `build`, `npx vitest run`; replay of NZDCAD Darwinex 2026-12-09 against production candles (DB tunnel) | ✅ | 410 tests pass. The new "does not re-arm" test fails without the change. The replay keeps only the 00:15 signal; the 05:30 one is gone. | 1 | 0.5 |
