# 086 — Engine pairs per account

> Status: **closed**
> Follows: [082 — Engine settings per account](../../../../specs/082-engine-account-settings/en/requirements.md)

## Context
Each engine account (spec 082) trades the signals of every pair its broker sends. The trader wants to choose, per account, which pairs the engine trades.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want to turn pairs on or off for the engine in each account, so that it only trades the pairs I choose there.

## Acceptance criteria
- AC 1. WHEN the trader opens an account in Engine › Settings THEN a **Pairs** row shows one chip per pair the broker sends (its active pairs), orange when on and grey when off, with "N of M on".
- AC 2. WHEN the trader clicks a chip, or "All" / "None" THEN the pairs change and are saved at once; a failed save rolls back with a toast.
- AC 3. WHEN a signal of a pair turned off arrives THEN the engine does not trade it and the log records a skip "Pair off".
- AC 4. WHEN a pair is turned off while the engine holds an entry on it THEN that entry is still managed as before (closed at the next signal or at 22:45).
- AC 5. Every pair starts on; a pair activated later in Settings › Visibility starts on.
- AC 6. The accounts list shows a **Pairs** column "on / total".
- AC 7. The settings log line of the account lists the pairs turned off ("Pairs off: EURGBP, GBPCAD" or "All pairs").

## Out of scope
- Different settings (risk, target…) per pair.
