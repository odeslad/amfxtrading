# 090 — Pinned positions in the side menu · Verification

| Task | Mechanism | Commands | Result | Est | Actual |
|---|---|---|---|---|---|
| 1 | lint + build + vitest | `eslint src/app/layout src/lib/pinnedPositions* src/features/journal` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 25 tests pass (5 new on pin pruning); feed mounted in `AppLayout`, pins in `positions.pinned`, list hidden until the sidebar opens, pin dropped 5 s after its broker stops reporting it | 1.5 | 0.5 |
| 2 | lint + build + vitest | `eslint src/features/journal src/features/chart src/lib src/shared/ui/icons.tsx` · `npm run build` · `npx vitest run` | ✅ clean, build OK, 25 tests pass; `PinToggle` (grey / orange `IconPin`) first column of Positions and next to the symbol on mobile cards; chart menu Pin / Unpin for market positions only | 1 | 0.5 |
| 3 | manual (user validation) | push `daefd9c`, frontend deploy | ✅ user: "perfecto" | 0.25 | 0.1 |
| 4 | manual | close and archive | ✅ | 0.1 | 0.1 |

**Total**: Est 2.85 SP · Actual 1.2 SP. Calibration: reusing the live store and an existing menu builder keeps a cross-screen feature near one point.
