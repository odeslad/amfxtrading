# 106 — Swing stop placement and MAE · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | Generate and build clean. The diff against production is exactly the migration: `strategy_settings."stopPlacement"` (text, default `candle`) and `swing_trades."maeR"` (double, default 0). The columns keep the tables' camelCase names instead of the snake_case the design first wrote. Deviation from the task's text: the diff is against production through a read-only tunnel, as in spec 099, because a diff from the migrations folder needs a shadow database. | 0.25 | 0.25 |
