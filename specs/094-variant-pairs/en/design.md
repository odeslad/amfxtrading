# 094 — One pair list per variant · Design

## Approach

The variant stores the pairs it **trades** as one list of six-letter cross names (`["EURUSD", …]`), no broker. Everything that read "the variant's pairs off for this broker" now reads "is this pair in the variant". The 21 crosses are a fixed list shared by the backend and the frontend.

## Data flow

```
variants panel ── PUT /strategies/:id/variants/:vid { pairs } ──► strategy_variants.pairs
                                                                      │
engine (signal on broker B, pair P) ◄── compose: on unless P ∉ pairs ─┘
watchlist / stats ◄── GET /strategies (variant.pairs) ── filter rows by P ∈ pairs
```

## Per layer

**db** — `strategy_variants.pairs jsonb NOT NULL` replaces `pairs_off`. Hand-written migration:
1. add `pairs`;
2. fill it with the 21 crosses minus the pairs off of the broker that decides (AC 3): the broker of the account that is on and uses the variant, else of any account using it, else the union of every broker's list;
3. drop `pairs_off`.
Rehearsed on production inside `BEGIN … ROLLBACK` first, as in 092.

**backend**
- `strategies/catalog.ts`: `CROSSES` (the 21 pairs) and `crossOf(symbol)` (first six letters, upper case) so a broker suffix (`EURUSD.r`) still matches.
- `routes/strategies.ts`: variant body `{ name, fromHour, target, pairs }`; `pairs` = unique crosses, 1 to 21. `GET /strategies` returns `pairs`.
- `strategies/account-settings.ts`: `composeAccountSettings` keeps the `pairsOff` field for `GET /engine/settings` and the engine, now derived as `CROSSES − pairs`; `pairsOffOf`, `splitAccountSettings`, `PairsOffByBroker` go.
- `engine/engine.ts`: the skip checks `crossOf(symbol)` against the variant's pairs ("Pair off" log unchanged).
- `routes/engine.ts` + `strategies/store.ts`: `PUT /engine/settings/:broker`, `parseAccountSettings`, `saveAccountSettings` go (nothing calls them since 093).

**frontend**
- `lib/useStrategies.ts`: `Variant.pairs: string[]`; `VariantInput` likewise.
- `features/strategies/crosses.ts`: `CROSSES` and `inVariant(variant, symbol)` (via `sameSymbol`).
- `VariantsPanel`: one `PairPicker` over `CROSSES` (`pairsOff` = crosses not chosen); New / Delete spaced 16 px (done locally).
- `EngineAccountsTable`: Pairs = chosen pairs active on the broker / broker's active pairs; only visible brokers listed. `EngineSettings` hint: "edit them with the pencil above".
- `WatchlistPage`, `WatchlistStats`: `inVariant` instead of `isPairOff`; `pairsFilter.ts` goes.

## Contract and deploy

The variants API changes shape (`pairsOff` → `pairs`): the backend ships first and for the minutes until the frontend deploys, saving pairs from the old page fails with 400 (reading still works — the old page ignores the new field and shows every pair on). No EA change.

## Mockup

Artboard 2 of the 093 mockup (https://claude.ai/artifact/2mRdKhSDbiUNxUBanLFwJG) with one pair block instead of one per broker — to update before the frontend task.

## Risks
- A variant saved with no pairs would stop the engine on that account: the API refuses an empty list.
- Suffixed broker symbols: matched by their first six letters on both sides.
