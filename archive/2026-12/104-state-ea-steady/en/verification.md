# 104 — A State EA that keeps its pace · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | compile + review | `scripts/compile-ea.ps1` on a scratch copy (local MetaEditor) | ✅ | 0 errors, 0 warnings. Batch fields and order reviewed against v3.18: symbol, bid, ask, time, broker_offset, then time/open/high/low of m5, m15, h1, h4, d1, w1, same rounding. Candles read from MT4 once a second, stretched by the bid in between, a new candle opened when the server time passes its length (aligned on the previous one, so any broker's D1/W1 alignment holds). Slow pass log added. ea/docs updated. | 2 | 1 |
| 2 | compile | `scripts/compile-ea.ps1` on a scratch copy (local MetaEditor) | ✅ | 0 errors, 0 warnings. Every `STATE_EVERY_S` a round writes `account.json`, then one candle file (100 bars) per pass, 90 passes; `history.json` written at start (full export) and on change only; `positions.json` and its writer removed. ea/docs and the CLAUDE.md note on `positions.json` updated. | 1 | 0.5 |
| 3 | compile | `ea/scripts/compile-ea.ps1` on a scratch copy (local MetaEditor) | ✅ | 0 errors, 0 warnings. `[PACE]` line once a minute: passes, gap max, pass avg/max, pipe write max, pipe fails. Context: after the v3.19 deploy, `pipe_samples` 11:12–11:26 UTC showed ~450 batches, ~53 positions/min, `maxGapS` ~2 s (same as before), no slow pass lines; backend CPU ~10 %, no WS drops. | 0.5 | 0.25 |
| 4 | compile | `ea/scripts/compile-ea.ps1` on a scratch copy (local MetaEditor) | ✅ | 0 errors, 0 warnings. `OnTimer` kills the timer and loops `RefreshRates` + pass + `Sleep(100 − pass)` until `IsStopped()`. Evidence for the change: `[PACE]` solidary marquez 12:08–12:19: 384–455 passes/min, gap max 1.3–7.3 s, pass avg 0.3 ms, pass max ≤ 13 ms, pipe write max ≤ 10 ms, 0 fails. | 0.75 | 0.25 |
| 5 | manual | `[PACE]` from the Experts tab + psql read-only over the tunnel + user check | ✅ | Calm check passed 2026-12-11: v3.21 loaded on all terminals with no hang; `[PACE]` solidary marquez 546–548 passes/min, gap max 121–161 ms, pipe write max ≤ 13 ms, 0 fails; `pipe_samples` all 11 brokers 547–549 batches and 57 positions/min, `maxGapS` 0.1–0.2 s (morning: ~430, ~53, 2–4 s); user confirmed the app and current candles look right. Pending: the next news release. The user confirmed the validation on production on 2026-12-19 ("las dos están validadas"); the check during a news release was not recorded separately. | 0.5 | 0.5 |
| 6 | manual | — | ✅ | Spec closed and archived on 2026-12-19. The EA was not compiled again: `ea/` has not changed since the v3.21 the terminals run. | 0.25 | 0.25 |

## Est vs Actual

**Total:** 5 SP estimated, 2.75 SP actual (tasks 1–4: 4.25 vs 2; tasks 5 and 6 taken at their estimate, their effort was not measured).

**Calibration:** the EA changes were smaller than estimated once `[PACE]` showed where the time went.
