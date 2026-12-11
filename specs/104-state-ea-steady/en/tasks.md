# 104 — A State EA that keeps its pace · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: EA only (the pipeline compiles, distributes and reloads the terminals).

- [x] 1. [ea] Light 100 ms pass: the EA keeps each pair's current candle per timeframe (new candle from `TimeCurrent()` for M5–D1, high/low from the bid), corrects it from MT4 once a second, builds the batch with `StringAdd`; same message format; slow pass log (> 300 ms, at most one line every 10 s); version 3.19 · **Verify:** pipeline compile (MetaEditor) + review that the batch fields match v3.18 · **Est:** 2 SP
- [x] 2. [ea] File work in small pieces: every 60 s a round writes `account.json` then one candle file (100 bars) per pass; `history.json` only on change and at start; `positions.json` removed · **Verify:** pipeline compile (MetaEditor) · **Est:** 1 SP
- [x] 3. [ea] Pace log: once a minute the EA prints `[PACE]` with the timer passes, the longest gap between passes, the average and longest pass and the longest pipe write and failed writes, to tell whether MT4 skips timer events or the pipe write stalls (added after the first calm check: v3.19 kept ~450 batches and ~53 positions per minute with 2 s gaps and no slow pass); version 3.20 · **Verify:** pipeline compile (MetaEditor) · **Est:** 0.5 SP
- [ ] 4. [infra] Push `master` (EA pipeline only) and **validate on production**: the terminals load v3.20 and print `[PACE]` lines (Experts tab); `pipe_samples` shows close to 600 batches and 60 positions/accounts per minute per broker with `maxGapS` < 1 s; the chart's current candle matches MT4 on M5 and H1; candle files and `history.json` keep updating; at the next news release the app keeps updating (if not, rollback as in design.md) · **Verify:** manual (psql read-only over the tunnel + user's confirmation) · **Est:** 0.5 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 4.25 SP
