# 091 — Weekly timeframe (W1) · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + typecheck + test | `npm run lint` · `npm run typecheck` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 395 tests pass (W1 close, missing W1 from older EAs, W1 default target, sync lists); `w1_*` optional in `TickData`; the named-pipe timing test failed once under load and passed on both reruns (unrelated) | 1.5 | 0.5 |
| 2 | pipeline compile + terminal reload | push `ea/**` → EA pipeline (MetaEditor compile) → watchdog reloads the terminals; check `bridge/candles_<SYM>_W1.json` | ✅ deployed (`e9c2e5c`), terminals reloaded; `candles_EURUSD_W1.json` written 11:36–11:37 in the 11 connected bridges (isa and FTMO offline on purpose); State 3.18 (`w1_*` in the tick, W1 files at start and every 60 s), Commands 2.26 (`LabelToPeriod("W1")`) | 1 | 0.25 |
| 3 | lint + build + vitest | `eslint src/features/chart src/features/journal src/lib` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 25 tests pass; W1 in toolbar, alerts, New Trade, sync, notifications and split layouts; live W1 candle from `w1_*` (skipped when an older EA omits it); W1 keeps its Sunday bars (the weekend filter skips W1), live time taken from the tick, year-start lines only; D1 ⇄ W1 next-timeframe | 2 | 0.75 |
| 4 | manual (user validation) | push backend `85c18bc`, EA `e9c2e5c`, frontend `94316d7` | ✅ W1 chart matches MT4 (same weekly bars, Sunday opens, live candle); W1 row in Settings › Data syncs through the Commands EA; "Only on W1" in the indicators panel; user: "ok" | 0.75 | 0.25 |
| 5 | manual | close and archive | ✅ | 0.1 | 0.1 |

**Total**: Est 5.35 SP · Actual 1.85 SP. Calibration: adding a timeframe is mostly list edits; the real work was the chart's weekend filter, which would have hidden every W1 bar.
