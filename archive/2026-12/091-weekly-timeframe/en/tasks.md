# 091 — Weekly timeframe (W1) · Tasks

Each task is one conventional commit. Deploy order: backend → EA → frontend.

- [x] 1. [backend] Accept W1 everywhere D1 is: file watcher, candle close, cross alerts, notifications, timeframe map, candle sync (default target 1 000), split layouts · **Verify:** lint + typecheck + test (new W1 cases) · **Est:** 1.5 SP
- [x] 2. [ea] State 3.18: `w1_*` in the tick and W1 candle files; Commands 2.26: W1 sync · **Verify:** pipeline compile + user reloads the terminals; `candles_<SYM>_W1.json` appears in `bridge/` · **Est:** 1 SP
- [x] 3. [frontend] W1 in every timeframe selector, live W1 candle, chart spacing and year lines, W1 sync row · **Verify:** lint + build + vitest · **Est:** 2 SP
- [x] 4. [infra] Push (backend, then EA, then frontend) and **validate on production**: W1 chart with history and live candle at the right place; sync W1 in Settings › Data; W1 in MA templates, alerts, notifications and split layouts · **Verify:** manual (user validation) · **Est:** 0.75 SP
- [x] 5. [specs] Record Est vs Actual, close and archive · **Verify:** manual · **Est:** 0.1 SP

**Total estimate**: 5.35 SP
