# 091 — Weekly timeframe (W1) · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + typecheck + test | `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 395 tests pass (W1 close, missing W1 from older EAs, W1 default target, sync lists); `w1_*` optional in `TickData`; the named-pipe timing test failed once under load and passed on both reruns (unrelated) | 1.5 | 0.5 |
