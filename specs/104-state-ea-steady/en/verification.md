# 104 — A State EA that keeps its pace · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | compile + review | `scripts/compile-ea.ps1` on a scratch copy (local MetaEditor) | ✅ | 0 errors, 0 warnings. Batch fields and order reviewed against v3.18: symbol, bid, ask, time, broker_offset, then time/open/high/low of m5, m15, h1, h4, d1, w1, same rounding. Candles read from MT4 once a second, stretched by the bid in between, a new candle opened when the server time passes its length (aligned on the previous one, so any broker's D1/W1 alignment holds). Slow pass log added. ea/docs updated. | 2 | 1 |
