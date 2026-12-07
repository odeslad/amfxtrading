# 082 — Engine settings per account

> Status: **closed**
> Follows [077-watchlist-engine-core](../../077-watchlist-engine-core/en/requirements.md) and [080-engine-tunable-rules](../../080-engine-tunable-rules/en/requirements.md).

## Context
The engine has one set of settings for every chosen account: one on/off, one From, Target, risk, pause and spread filter. The trader wants each account (DEMO, FTMO…) to have its own, to run them differently.

## Affected layers
- db · backend · frontend

## User stories
- As a trader, I want each account to have its own engine settings, so that I can trade a demo and a funded account differently.
- As a trader, I want one master switch, so that I can stop the engine everywhere at once.

## Acceptance criteria
- AC 1. WHEN I open Desk › Engine THEN I see a master "Engine on/off" and a list of the accounts with a summary of each; picking one shows its own on/off, From, Target, Risk per 1R, No new trades, Spread filter and Spread saving.
- AC 2. WHEN the master switch is off THEN no account opens new trades, whatever its own switch says; open trades keep their stop and exit rules.
- AC 3. WHEN an account is off THEN it opens nothing; the others go on.
- AC 4. WHEN I change a setting of an account THEN it is saved at once, applies to that account from its next signal, and a `settings` line in the log names the account and its values.
- AC 5. WHEN this ships THEN today's settings become DEMO's (on as today); every other account starts off with the defaults.
- AC 6. WHEN an account is added to the backend's brokers THEN it shows in the list, off, with the defaults.
- AC 7. The fixed rule (close at 22:45) stays below, common to every account.

## Out of scope
- Engine stats (spec 083).
- Settings per pair.
