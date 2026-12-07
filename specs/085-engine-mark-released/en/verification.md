# 085 — Engine mark: managed or released · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | vitest + lint + typecheck + build | `npm run lint` · `npm run typecheck` · `npm run build` · `npm test` | ✅ clean; 390 tests pass (AC 9 test now checks `isEngineManaged` before and after a change by hand) | 1 | 0.5 |
