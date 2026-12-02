# 069 — Week and Month P&L, and Accounts columns · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: db + backend (pushed alone) → frontend.

- [x] 1. [db] Add `settings_display.hiddenAccountColumns text[] NOT NULL DEFAULT '{}'` (schema + hand-written migration) · **Verify:** `prisma generate` + `npm run build` · **Est:** 0.5 SP
- [x] 2. [backend] `tradingWeekAt` / `tradingMonthAt` in `trading-day.ts`; week and month starts in `store/day-pnl.ts` (stored day starts, `balances` fallback for the current week and month, own operations sum); `update`/`peek` return `{ day, week, month }`; `account` WS message gains `weekPnl` and `monthPnl` · **Verify:** vitest (period boundaries, fallback, operations) + lint + typecheck + build · **Est:** 3.5 SP
- [x] 3. [backend] `routes/settings.ts` reads and saves `display.hiddenAccountColumns`, validating known keys without `broker` (400 otherwise) · **Verify:** vitest + build · **Est:** 1 SP
- [x] 4. [frontend] Shared `features/journal/accountColumns.ts`; Accounts table and `AccountCard` show Week and Month P&L after Day P&L and hide the columns/fields turned off (summary row always stays) · **Verify:** `npm run build` + local check against the mockup · **Est:** 2.5 SP
- [ ] 5. [frontend] Settings › Journal section "Accounts columns": one `Toggle` per column, Broker on and disabled, autosaved · **Verify:** `npm run build` + local check (desktop and mobile) · **Est:** 1.5 SP
- [ ] 6. [infra] Push `master` (backend alone first; frontend when the user asks) and **validate on production**: Journal › Accounts shows Week and Month P&L per account (demo: compare with the day figure and history), "—" for offline accounts; turning a column off in Settings › Journal hides it in the table and in the cards, also on another device · **Verify:** manual (user validation) · **Est:** 1 SP
- [ ] 7. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 10.25 SP
