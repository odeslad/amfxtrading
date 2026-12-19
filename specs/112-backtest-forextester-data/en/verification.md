# 112 — Forex Tester history in Backtest · Verification

## Task 1 — `services/forextester.ts` · ✅ pass

- **Mechanism:** vitest + lint + typecheck + build.
- **Commands** (in `backend/`): `npx vitest run src/services/forextester.test.ts` · `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run`.
- **Evidence:** 29 tests of the new file pass (a good line, 12 kinds of bad line, the offset on both sides of the March and November changes and in 2015, the two hours checked against FTMO, the week opening on Monday 00:00 in both seasons, H4 blocks from 00:00, a D1 per date with no Sunday, W1 on the Sunday before its Monday, short groups kept, input left untouched, candles out of order rejected). Lint clean, typecheck OK, build OK, whole suite 538 tests in 59 files pass.
- **Est vs Actual:** 2 SP vs 1 SP — three small pure functions, no surprise in the files.
