# 067 — Sharp drawings · Verification

| Task | Mechanism | Outcome | Est | Actual |
|---|---|---|---|---|
| 1 | headless Chrome + repaint time + eslint + build | ✅ (scale change 🕐) | 1 SP | 0.75 SP |
| 2 | headless Chrome + eslint + build + user review in local | ✅ | 1 SP | 0.75 SP |

## Task 1 — [frontend] canvas at screen resolution
- Old and new `DrawingManager` on a real chart at 1×, 1.5× and 3×: same CSS size (700×450), bitmap 700×450 / 1050×675 / 2100×1350, same rectangle after selecting and dragging, same hits; handles, labels, text, marker, symbol and Fibonacci in place ✅.
- 500 repaints: old 205 / 302 / 207 ms, new 172 / 240 / 230 ms (headless, no GPU): no measurable cost ✅.
- eslint ✅ · build ✅.
- 🕐 Live change of scale or zoom, ruler and new text: in the local review of task 2.

## Task 2 — [frontend] sharp strokes
- Headless Chrome with the real code at 1×, 1.5× and 3×: same selecting and dragging as before; screenshots at 1× and 1.5× like the mockup ✅. eslint ✅ · build ✅.
- User review in local ✅: one pixel less than the first version (option A).
- 🕐 Live zoom or scale change, ruler, new text and mobile: in the production validation.
