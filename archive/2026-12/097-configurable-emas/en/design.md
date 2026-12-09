# 097 — Configurable EMAs and watchlist recompute · Design

## Approach

### db
`strategy_settings` gains six integer columns with today's values as defaults: `d1Fast` 50, `d1Slow` 200, `h1Fast` 24, `h1Slow` 48, `m5Fast` 12, `m5Slow` 24. `watchlist_days` gains `periods` (text, e.g. `50/200·24/48·12/24`), the periods each stored day was computed with. Existing rows get today's key; days stored before spec 096 also need recomputing, so the migration sets a placeholder key `pre-096` that differs from the current one and makes the first start recompute everything.

### backend
- **Periods in one place.** `watchlist/periods.ts` holds the current `EmaPeriods` in memory: `{ d1: [f, s], h1: [f, s], m5: [f, s] }`. It loads from `strategy_settings` at start (defaults if no row) and `periodsKey()` names them. The constants `H1_FAST`… `D1_SLOW` become `DEFAULT_PERIODS`.
- **Pure rules take the periods.** `replayDay(m5, h1, dayStart, dayEnd, periods)`, `d1StateOf(d1, dayStart, periods.d1)`, `rowOf`/`detailOf`/`liveEntry` (live EMA steps) and `backfill-cases` read them from the argument; nothing reads a constant.
- **Warm-up follows the slow period.** M5 and H1 load `max(300, 3 × slow)` candles before the day; D1 loads `max(600, 3 × slow)` days. A D1 pair without enough candles keeps `d1State: null` (case `with_normal`, as today).
- **Settings.** `PUT /strategies/:id/settings` accepts the six periods (optional, merged like the TPs). Each is an integer 2–500 and fast < slow in each pair; otherwise 400 with the reason. If any period changed:
  1. the store updates the in-memory periods;
  2. the live watchlist drops its pair states and rebuilds each pair at once (the engine follows through `PairSignals`);
  3. the recompute starts.
- **Recompute.** `watchlist-store.recompute()`:
  - Computes every stored day plus every missing closed day with the new periods, into memory. That is about 25 days × all pairs, a few thousand signals.
  - Then replaces `watchlist_days` and `watchlist_day_signals` in one transaction. If anything fails, nothing is written (AC 5).
  - The periodic fill does not run while it works.
  - A newer change while it runs cancels the old run and starts again.
  - At start, any stored day whose `periods` differ from the current key triggers the same recompute, so a restart mid-run finishes the job.
- **Status.** `GET /strategies` adds `recompute: { running, done, total } | null` to the day trading strategy; the frontend polls every 3 s while it runs. A WS message is not needed for a run of a few minutes.
- **Legend.** `catalog.ts` builds the H1/M5 legend lines from the periods in use.

### frontend
- **Settings panel.** `StrategySettingsPanel` adds an **EMAs** section above Take profit. It has three rows (D1 · H1 · M5), each with two `NumberInput`s (fast, slow). On blur, a changed value asks the same confirmation as the other settings: "Changing the EMAs recomputes the watchlist and its Stats".
  - A pair the backend refuses shows its error under the section.
  - While a recompute runs, the section shows `ProgressBar` + "Recomputing the watchlist · n / total days".
- **Watchlist labels.** The column and card labels (`H1 EMA 24`, `H1 EMA 48`, `M5 12 / 24`), the empty-state text and the legend's `D1 EMA 50 / 200` read the periods from `strategy.settings`.
- **Stats.** They reload when the recompute ends.

### Data flow
Settings PUT → periods store → (live rebuild → WS `watchlist` rows + engine) and (recompute → `watchlist_days` → Stats). EA ↔ backend contract unchanged.

## Files
- db: `backend/prisma/schema.prisma`, new migration.
- backend: `watchlist/periods.ts` (new), `watchlist-rules.ts`, `watchlist.ts`, `d1-state.ts`, `backfill-cases.ts`, `watchlist-store.ts`, `strategies/store.ts`, `strategies/catalog.ts`, `routes/strategies.ts` (+ tests).
- frontend: `lib/useStrategies.ts`, `features/strategies/StrategySettingsPanel.tsx`, `StrategyBar.tsx`, `features/watchlist/WatchlistTable.tsx`, Stats reload hook.

## Risks
- A recompute replays every day of every pair; on the VPS it is CPU work for a few minutes. It runs sequentially with an `await` between days so ticks keep flowing.
- Long slow periods (D1 500) need more D1 history than some brokers have: D1 state stays empty there.
- Stats change after the first deploy even without touching the EMAs: the pre-096 days are recomputed with the new touch rule. That is intended.

## Mockup
https://claude.ai/artifact/BCHrviBwvfE296WFd7t8Ho — artboards: 1 settings panel with the EMAs section · 2 confirmation after an edit · 3 refused value and recompute in progress (legend and columns with the new periods) · 4 mobile.
