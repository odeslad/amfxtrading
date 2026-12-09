# 093 — Desk by strategy (frontend) · Design

## Approach
Frontend only, on the API of spec 092 (`GET /strategies`, `PUT /strategies/:id/settings`, variants CRUD, `PUT /engine/accounts/:broker`, WS `strategies`).

- **`lib/useStrategies.ts`**: loads `/strategies`, reloads on WS `strategies` and on resync; exposes the strategies, `saveSettings`, `createVariant`, `updateVariant`, `deleteVariant` (409 → the accounts using it).
- **`features/strategies/`**:
  - `strategyRules.ts`: `inPause(crossAt, pauseFrom, pauseTo)`, the engine's `inOpeningHours` on the front (same day clock, session end 22:45), with tests.
  - `StrategyBar`: strategy selector (one option today) + legend chips (from the catalog, plus pause and spread filter); on mobile the legend opens from a "Rules" link.
  - `VariantPicker`: `Select` of the strategy's variants ("name · From · Target") + ✎ button; the choice kept on the device (`desk.variant`).
  - `VariantsPanel` (`SidePanel` wide): variant select, name, From, Target, accounts using it, `PairPicker` per broker, New / Delete; below, the strategy settings (pause, spread filter) with the engine-only note. Autosave like Settings (debounced per field).
- **Watchlist** (`WatchlistPage`, `WatchlistStats`, `statsMath`): From / Target / pairs come from the chosen variant; signals in the pause are skipped (row shows "· n in pause"); the device keys `watchlist.from`, `watchlist.target`, `watchlist.pairsOff` go; broker stays a view filter. `SignalDetailPanel` gets the variant's From / Target.
- **Engine** (`EngineSettings`, `EngineAccountsTable`, `EngineAccountSettings`, `useEngineSettings`): the bar on top with ✎; an account has on/off, variant (Select), risk, spread saving, saved with `PUT /engine/accounts/:broker`; the table shows variant instead of From / Target / pause / spread / pairs.
- `WatchlistPairsFilter` and `pairsFilter.ts` are removed if nothing else uses them (`PairPicker` stays in shared/ui).

## Risks
- Engine Stats compares with the list's R under each account's Target: unchanged (it reads the stored signals and the account's variant Target through the backend).

## Mockup
https://claude.ai/artifact/2mRdKhSDbiUNxUBanLFwJG — approved ("lo veremos en prod"). Artboards: 1 Watchlist with strategy strip and variant picker · 2 variants & strategy settings panel · 3 Engine › Settings with variant per account · 4 mobile.
