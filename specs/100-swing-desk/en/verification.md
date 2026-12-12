# 100 — Swing in the desk · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | lint + typecheck + test + build | `npm run lint`, `npm run typecheck`, `npx vitest run`, `npm run build` | ✅ | All clean, 449 tests passed (new: swing legend from swing settings, TPs included). `legend` takes the strategy settings; `GET /strategies` passes each strategy its own settings; swing legend gains the TP line (`none` for 0). | 0.75 | 0.25 |
