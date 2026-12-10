# 101 — Measure the news freeze · Design

## Approach
A small in-memory meter counts what happens during each minute. The server monitor (spec 051) already wakes up every minute to save its sample, so it saves the meter's figures in the same step. Nothing is sent to the pages and nothing changes in what they receive.

How the figures tell the parts apart:
- **The EA jammed:** a broker's pipe has a long silence while the backend's event loop delay stays low.
- **The backend jammed:** the event loop delay is high (around the length of the silence), and every broker shows the same silence.
- **The page fell behind:** pipes and backend are fine, but messages to the page were dropped or its connection was cut.

## db
- `server_samples` gains five nullable columns:
  - `backendCpu` (real, % of one core);
  - `loopMeanMs` (real);
  - `loopMaxMs` (real);
  - `wsSkipped` (int);
  - `wsCut` (smallint).
- New table `pipe_samples` (`time`, `broker`, `ticks`, `positions`, `account`, `maxGapS`), primary key `(time, broker)`. It is kept 7 days, like `server_samples`, and pruned with them.
- Both changes go in one hand-written migration.

## backend
- **`services/load-meter.ts` (new, pure counters):**
  - `notePipe(broker, kind, now)` counts a pipe message (`ticks`, `positions` or `account`) and keeps the longest gap between two messages of that broker.
  - `noteWsDrop(kind)` counts a skipped message or a cut connection.
  - `takeMinute(now)` returns the minute's figures and resets them. A broker that sent nothing all minute reports its silence so far (`now` minus its last message), so a full silence shows up.
- **`bridge/pipe-reader.ts`:** each parsed line calls `notePipe`. Gaps are measured where the backend reads the pipe. That is why the loop delay is stored next to them.
- **`ws/ws.ts`:**
  - A skip or a cut calls `noteWsDrop`.
  - Each client logs at most one line a minute: `[WS] <ISO> user N skipped (buffer X KB)` or `cut`.
  - Connect and disconnect lines gain the ISO time.
- **`services/server-monitor.ts`:**
  - `process.cpuUsage()` gives the backend's CPU over the minute, as a % of one core.
  - `perf_hooks.monitorEventLoopDelay({ resolution: 20 })` gives the mean and max delay in ms, reset each minute.
  - `saveMinute` writes those figures and the meter's into `server_samples`, and its broker rows into `pipe_samples`.
  - This only runs with `FEATURE_SERVER_MONITOR` on, as today, so a local backend writes nothing.

## Cost
A few counters per message and one histogram timer every 20 ms: well under 1 % of one core. Per minute, one more insert of up to about 12 rows.

## Reading it
After a news release, Claude reads the minutes around it over the tunnel (read-only) and reports which part jammed.

## Files
- db: `prisma/schema.prisma`, migration `…_load_meter`.
- backend: `services/load-meter.ts` (+ test), `bridge/pipe-reader.ts`, `ws/ws.ts`, `services/server-monitor.ts` (+ test).

## Contract
The EA ↔ backend contract and the WS messages do not change.
