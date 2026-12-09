# 093 — Desk strategies · Verification

| Task | Mechanism | Result | Evidence | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | ✅ | `npx eslint` clean on the new files; `npx vitest run src/features/strategies` 3/3 (`inPause`: open hours, pause, later pause end); `npm run build` ok. Also adds `IconEdit` to `shared/ui/icons.tsx` (no pencil existed). | 2.5 | 2 |
| 2 | lint + build + vitest | ✅ | Watchlist rows, the signal detail and Stats count only the variant's pairs, from its hour, outside the strategy pause, at its target; the caption shows "· n in pause". `statsMath` test for the pause added (11/11). Device keys `watchlist.from/target/pairsOff` and `WatchlistPairsFilter` removed. The pause count sits in the list caption, not on each row. | 1.5 | 1 |
| 3 | lint + build + vitest | ✅ | Engine › Settings: strategy bar with ✎ (variants panel) on top; an account keeps on/off, variant, risk and spread saving, saved with `PUT /engine/accounts/:broker`; the table shows the variant instead of From / Target / pause / spread. The account's variant is read from each variant's `accounts` (the backend unchanged). 22/22 tests. | 1.5 | 1 |
| 4 | manual (user validation) | ✅ | Frontend pushed and deployed (`index-Dllx8gqz.js`); the user's review found the variants panel listing hidden brokers (fixed, `6d09329`) and the per-broker pairs confusing, which led to spec 094 (one pair list per variant). Validated together with 094: "ok". | 0.5 | 0.5 |
| 5 | manual | ✅ | Closed and archived with 094. | 0.1 | 0.1 |

**Total**: Est 6.1 SP · Actual 4.6 SP. Calibration: the shared UI and the 092 API left only wiring; the real cost was the model question that production review raised.
