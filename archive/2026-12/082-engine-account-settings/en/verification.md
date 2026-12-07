# 082 — Engine settings per account · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1. [db] `engine_account_settings` | generate + diff against production + dry run | `npx prisma generate` · `prisma migrate diff --from-schema-datasource` (production) · the migration run inside a rolled-back transaction on production | ✅ pass | The diff is the new table and the dropped columns; the migration adds the copy between them. Dry run: `demo` on, From 23:00, Target 2R, Risk 0.5%, pause 22:45–02:00, spread 2×/10m; `engine_settings` left with `id`, `on`, `updatedAt`. This commit builds only with task 2 (the old code reads the dropped columns): both go in one push. | 0.5 SP | 0.5 SP |
| 2. [backend] Account settings | vitest + lint + typecheck + build | `npx vitest run` (390 pass) · `npm run lint` · `npm run typecheck` · `npm run build` | ✅ pass | `getMasterOn`, `getAccountsSettings`, defaults off; a signal trades only with master and account on. `GET /engine/settings` → `{ on, magic, accounts[] }` for every broker; `PUT /engine/settings` master; `PUT /engine/settings/:broker` (400 / 404), log line with the broker. New tests: master off, account off, parse master/account. | 2 SP | 1 SP |
| 3. [frontend] Accounts list + chosen account | lint + build | `npm run lint` · `npm run build` | ✅ pass | `useEngineSettings` (master + per-account saves, rollback with a toast); `EngineAccountsTable` (one row per account, the account name picks it, chosen row tinted, off rows muted; cards with a one-line summary on a phone); `EngineAccountSettings` beside the list (420 px), under it below 1024 px; choice kept in `?account=`. Checked on production (task 4): the table only exists after the backend deploy. | 1.5 SP | 1 SP |

## Close

- Task 4 — validation on production: ✅ validated by the user on 2026-12-07 (the engine traded DEMO that day: 36 trades). Est 0.25 SP · Actual 0.25 SP.
- Task 5 — close and archive: ✅. Est 0.25 SP · Actual 0.25 SP.

**Total**: Est 4.5 SP · Actual 3 SP. Calibration: implementation ran at about 63% of the estimate; validation waited for live market data.
