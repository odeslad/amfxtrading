# 067 — Sharp drawings · Tasks

Each task is one conventional commit. The project must build after every task. Deploy order: frontend only.

- [ ] 1. [frontend] Drawings canvas at the real resolution of the screen, following scale and zoom changes; same sizes and hit areas · **Verify:** headless Chrome at 100 %, 150 % and 3× (sizes, selecting, dragging, text, ruler, Fibonacci, scale change) + repaint time before/after + eslint + build · **Est:** 1 SP
- [ ] 2. [frontend] Trendlines, rectangles and Fibonacci lines on whole pixels, one real pixel thicker, pattern of the price lines, fill at 12 % · **Verify:** headless Chrome pixel check against the mockup + eslint + build + user review in local · **Est:** 1 SP
- [ ] 3. [infra] Push `master` (frontend when the user asks) and **validate on production**: chart with trendlines, rectangles and a Fibonacci on desktop and mobile; draw, select, drag, resize and delete; solid, dashed and dotted; change the browser zoom · **Verify:** manual (user validation) · **Est:** 0.5 SP
- [ ] 4. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/YYYY-MM/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 2.75 SP
