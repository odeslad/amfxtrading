# 094 — One pair list per variant

> Status: **draft**
> Follows: [092 · strategies & variants](../../../archive/2026-12/092-strategies-variants/en/requirements.md), [093 · desk strategies](../../093-desk-strategies/en/requirements.md)

## Context

Since spec 092 a variant keeps its pairs **per broker** (`pairsOff: { broker: [pairs] }`). On production this reads wrong: two accounts on the same variant show different pairs (demo 6 / 21, darwinex 0 / 21), and the variants panel lists one pair block per broker. The user's model is simpler: a variant chooses its pairs, its From and its Target, and knows nothing of brokers; an account trades the variant's pairs that its broker has. The watchlist reads the same list on any broker.

## Affected layers
- db · backend · frontend

## User stories
- As the operator, I want a variant to hold one list of chosen pairs, so that every account on it trades the same pairs.
- As the operator, I want the watchlist to show the variant's pairs on whichever broker I look at, so that it stays the engine's backtest.

## Acceptance criteria
- AC 1. WHEN a variant is created or edited THEN it holds one list of **chosen** pairs (no broker), at least one, from the 21 crosses of AUD, CAD, EUR, GBP, JPY, NZD and USD.
- AC 2. WHEN the engine gets a signal THEN it trades it only if the pair is in the account's variant; otherwise it logs "Pair off" as today.
- AC 3. WHEN the migration runs THEN each variant keeps the pairs that were on for the broker of the account using it — the account that is on when several use it (demo: its 6; darwinex: all 21); a variant with no account keeps the pairs on in every broker it listed (all 21 when none were off).
- AC 4. WHEN the variants panel opens THEN it shows one pair block (the 21 crosses) for the variant.
- AC 5. WHEN Engine › Settings lists the accounts THEN the Pairs column shows the variant's chosen pairs that exist on the account's broker over the broker's active pairs, and lists only visible brokers.
- AC 6. WHEN the watchlist and its Stats read a variant THEN they keep only the signals of the variant's pairs, on every broker.
- AC 7. WHEN the old per-account save `PUT /engine/settings/:broker` is called THEN it no longer exists (404); `GET /engine/settings` keeps its shape with `pairsOff` derived from the variant.
- AC 8. Pending fixes from 093 validation: the variants panel's New / Delete buttons are spaced from the pairs; the Variant hint names the pencil in words.

## Out of scope
- Pairs other than the 21 crosses.
- Variants per broker or per account.
- The Swing strategy.
