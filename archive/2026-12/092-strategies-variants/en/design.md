# 092 — Strategies and variants (backend) · Design

## Approach
Three levels on the server, read together into the same `AccountSettingsValue` the engine uses today, so the engine's decisions don't change:

```
strategy (code: type, legend) ─┬─ strategy_settings (pause, spread filter)
                               └─ strategy_variants (name, fromHour, target, pairsOff per broker)
engine_account_settings (on, riskPct, spreadSaving, variantId) ──► variant
```

## DB (`backend/prisma`)
- `strategy_settings`: `strategy` (text PK, `day-trading`), `pauseFrom`, `pauseTo`, `spreadRatio`, `spreadWindow`, `updatedAt`.
- `strategy_variants`: `id` serial, `strategy`, `name`, `fromHour`, `target`, `pairsOff` jsonb (`{ broker: [pairs] }`), `updatedAt`; unique `(strategy, name)`.
- `engine_account_settings.variantId` → `strategy_variants.id` (nullable, `ON DELETE RESTRICT`).
- **Data migration** (hand-written SQL): `strategy_settings` from the `demo` row (defaults otherwise); one variant per account row, named after the broker, with its `fromHour`, `target` and `{ broker: pairsOff }`; the account points to it.
- A later migration drops the moved columns (`fromHour`, `target`, `pairsOff`, `pause*`, `spread*` but `spreadSaving`) once the code no longer reads them.

## Backend
- `strategies/catalog.ts`: the types in code — `day-trading`: name, legend lines (H1 EMA 24/48 trend and zone · M5 EMA 12/24 cross · stop at the signal's stop · day end 23:00 Madrid).
- `strategies/store.ts`: read/write strategy settings and variants; `accountSettings(broker)` composes account + variant (its `pairsOff[broker]`) + strategy settings into today's `AccountSettingsValue`; accounts without variant fall back to the defaults (off).
- `engine.ts`: `getAccountSettings` / `getAccountsSettings` use the composed value. Nothing else changes.
- **Compatibility** (AC 8): `GET /engine/settings` returns the composed values; `PUT /engine/settings/:broker` splits the body: execution fields to the account, From / Target / its pairs to the account's variant (created, named after the broker, if it has none), pause and spread filter to the strategy settings (shared by every account).
- **New API** for spec 094:
  - `GET /strategies` → `[{ id, name, legend, settings, variants: [{ id, name, fromHour, target, pairsOff, accounts }] }]`
  - `PUT /strategies/:id/settings`
  - `POST /strategies/:id/variants` · `PUT /strategies/:id/variants/:variantId` · `DELETE …` (409 while an account uses it)
  - `PUT /engine/accounts/:broker` `{ on, variantId, riskPct, spreadSaving }`
  - WS `strategies` to every client after any change; each change is logged as an engine event like today.
- Validation reuses the current option lists (`engine-rules.ts`, `STATS_TARGETS`).

## Risks
- Through the old screen, changing an account's pause or spread filter now changes it for every account (they belong to the strategy). Today only DEMO trades, so nothing visible changes.
- The migration must keep every account's values: checked by comparing `GET /engine/settings` before and after on production.

## Mockup
None: backend only.
