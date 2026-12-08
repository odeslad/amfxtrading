# 092 — Strategies and variants (backend)

> Status: **closed**
> Epic: [Strategies](../../../../epics/strategies/concept.md), candidate spec 1

## Context
The day-trading section has its settings split: each engine account stores From, Target, pairs off, pause and spread filter (`engine_account_settings`), while the watchlist keeps broker, From, Target and pairs on the device. The epic groups them into **strategy → variants → engine per account**. This spec builds that model on the server and moves the engine onto it, with no change in what the engine trades. Guiding idea: **the watchlist is the backtest of the engine** — same variant, same strategy settings; only execution (on/off, risk, spread saving, live spread filter) is the engine's own.

## Affected layers
- db · backend

## User stories
- As a trader, I want the day-trading rules to be one strategy with its own settings, so that more strategies can be added later.
- As a trader, I want named variants (pairs per broker, From, Target) that both the watchlist and the engine use, so that what I see and what is traded never differ.

## Acceptance criteria
- AC 1. The backend knows a catalog of strategy types in code; today only **Day trading**, with its legend: H1 EMA 24/48 trend and zone, M5 EMA 12/24 cross as signal, stop at the signal's stop, day end 23:00 Madrid.
- AC 2. Day trading has **strategy settings** stored on the server: pause (from / to) and spread filter (ratio / window), editable, shared by all its variants.
- AC 3. A strategy has **variants** stored on the server: name (unique within the strategy), pairs off per broker, From hour and Target.
- AC 4. Each engine account points to one variant and keeps only its execution settings: on/off, risk and spread saving.
- AC 5. WHEN the migration runs THEN each account with settings becomes a variant named after it, with its current From, Target and pairs off, assigned to it; the strategy settings take DEMO's pause and spread filter (defaults if DEMO has no row).
- AC 6. The engine trades with its account's variant (From, Target, pairs off) and the strategy settings (pause, spread filter): the same signals as before the migration.
- AC 7. An API lists strategies (type, legend, settings, variants) and creates, edits and deletes variants; a variant in use by an engine account cannot be deleted.
- AC 8. Until the frontend moves (spec 094), the current engine screens keep working: the existing settings endpoints read and write through the account's variant and the strategy settings.

## Out of scope
- Watchlist and Stats per variant (spec 093); the Desk screens (spec 094); the Swing strategy. The watchlist and its Stats will apply the strategy's pause like the engine (spec 093); the spread filter stays engine-only, since it needs the live spread.
