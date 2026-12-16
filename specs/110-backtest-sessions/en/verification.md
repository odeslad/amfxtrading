# 110 — Backtest saved sessions · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | prisma generate + migrate diff + build | `npx prisma generate`, `npx prisma migrate diff` (schema before → schema after), `npm run build` | ✅ | Client generated and build OK. The migration `20261216100000_backtest_sessions` is the SQL Prisma prints for the change of the schema (table, index on `userId`, unique `userId` + `name`, foreign key), so the diff between both is empty. Not applied to any database yet: it runs with the backend deploy (task 3). | 0.5 | 0.25 |
