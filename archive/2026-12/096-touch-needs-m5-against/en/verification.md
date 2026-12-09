# 096 — A zone touch counts only with M5 against · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | vitest + build + local replay | `npm run lint`, `typecheck`, `build`, `npx vitest run`; replay of NZDCAD Darwinex 2026-12-09 against production candles (DB tunnel) | ✅ | 410 tests pass. The new "does not re-arm" test fails without the change. The replay keeps only the 00:15 signal; the 05:30 one is gone. | 1 | 0.5 |
| 2 | manual (user) | push `b75d212`, backend deploy, `/health` | ✅ | The user checked the NZDCAD Darwinex detail for 2026-12-09: the row shows 0 signals and the 05:30 signal is gone. Later misses at 07:45 and 10:00 were checked against the candles: the price stayed 0.7 and 2 pips above the H1 EMA 24 (no touch); the user keeps the rule as it is. | 0.25 | 0.5 |
| 3 | manual | close and archive | ✅ | — | 0.25 | 0.25 |

**Total**: Est 1.5 SP · Actual 1.25 SP. Calibration: a one-line rule change with a replay against production candles fits in half an hour.

Pending: days stored before the deploy keep the old rule until the recompute (spec 097).
