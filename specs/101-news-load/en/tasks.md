# 101 — Measure the news freeze · Tasks

Each task is one conventional commit. The project must build after every task. Tasks of different layers never share a commit. Deploy order: db + backend in one push (backend deploy alone).

- [x] 1. [db] `server_samples` gains `backendCpu`, `loopMeanMs`, `loopMaxMs`, `wsSkipped`, `wsCut` (nullable); new table `pipe_samples` (`time`, `broker`, `ticks`, `positions`, `account`, `maxGapS`, PK `(time, broker)`); one hand-written migration · **Verify:** `prisma generate` + build + `prisma migrate diff` against production over the tunnel shows exactly the migration · **Est:** 0.5 SP
- [x] 2. [backend] `services/load-meter.ts` (pipe counts and longest gap per broker, WS drops and cuts, `takeMinute`); `pipe-reader` and `ws` feed it; WS skip/cut logged with time, at most once per client per minute; connect/disconnect lines with time · **Verify:** vitest (gaps across minutes, a silent broker reports its silence, counts reset; WS log throttled) + lint + build · **Est:** 1.5 SP
- [ ] 3. [backend] The server monitor stores the backend's CPU (`process.cpuUsage`), event loop delay mean/max (`monitorEventLoopDelay`), WS drops and the per-broker pipe rows each minute; `pipe_samples` pruned at 7 days · **Verify:** vitest (saveMinute writes both, prune) + lint + build · **Est:** 1 SP
- [ ] 4. [infra] Push `master` (backend deploy alone) and validate on production: rows in `server_samples` (new columns filled) and `pipe_samples` each minute for every live broker; at the next news release the user notes the freeze and Claude reports from the stored minutes which part jammed · **Verify:** manual (psql read-only over the tunnel + user's confirmation) · **Est:** 0.5 SP
- [ ] 5. [specs] Record Est vs Actual in `verification.md` (both languages), mark the spec closed and archive it under `archive/2026-12/` · **Verify:** manual · **Est:** 0.25 SP

**Total estimate**: 3.75 SP
