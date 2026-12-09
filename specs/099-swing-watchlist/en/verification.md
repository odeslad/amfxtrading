# 099 — Swing strategy and its watchlist · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration: `swing_trades` and its two indexes. | 0.5 | 0.25 |
| 2 | vitest + build | `npm run lint`, `typecheck`, `build`, `npx vitest run` | ✅ | 8 new tests in `swing-rules.test.ts`, all green (429 in total): buy with a bullish D1 and its stop under the dip; nothing against the D1 state or without one; the mirror sell; stop checked before the TP (-1R); TP of the D1 case; EMA exit only after two higher daily lows (held with flat lows, closed with rising ones); a second cross ignored while open (the test data has two crosses up, checked); `improvingDays` counts days that are not in a row. | 3 | 1.25 |
