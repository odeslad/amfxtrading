# 096 — A zone touch counts only with M5 against · Design

## Approach
`stepEntry` in `backend/src/watchlist/watchlist-rules.ts` re-arms a pair on every touch:

```ts
if (next && touched) next = { ...next, armed: true };
```

The re-arm also asks that the M5 EMAs, at the close of the touching candle, run against the entry's direction:

```ts
if (next && touched && against(next.direction, m5.fNow, m5.sNow)) next = { ...next, armed: true };
```

- **Joining** already requires M5 against, so it stays as it is. On a closed candle it reads the EMAs before that candle (`fPrev`/`sPrev`); between closes (`liveEntry`) it reads the last closed values. Both read M5 before the price reaches the zone, which is what "M5 against" means when joining.
- **Every consumer** goes through `replayDay`: the live watchlist (`rebuild` on each M5 close), the signal detail, the stored days (`storeDay`), and the engine (`PairSignals` from the rebuild). The change reaches all of them, and no other code changes.
- **Days already stored** keep the signals of the old rule until the recompute in spec 097.

## Files
- `backend/src/watchlist/watchlist-rules.ts`: the re-arm condition.
- `backend/src/watchlist/watchlist-rules.test.ts`: two cases. A touch with M5 in favour does not re-arm; a touch with M5 against does.

## Verification
vitest plus `npm run build`. A local replay of NZDCAD on Darwinex for 2026-12-09 against the production candles, over the DB tunnel, must no longer show the 05:30 signal.

## Risks
- Fewer signals. That is the purpose of the change, but the engine will trade less from the deploy on.
- The stats mix both rules until spec 097 recomputes the stored days.
