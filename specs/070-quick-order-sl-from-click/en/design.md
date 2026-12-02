# 070 — Quick orders: stop loss from the chart click · Design

## Approach
The rule "this quick order needs its SL from the click" lives in one frontend helper and drives the menu, the order plan and the Settings form. The backend only stops requiring a stop loss in pips for Risk %, since it cannot tell a preset's sizing from the saved configuration alone. Risk lots are still computed by the backend from the SL sent in each command, as for New Trade.

## Per layer

### backend
- `routes/quick-orders.ts` `parseQuickOrders`: drop the two rules "risk % sizing needs a stop loss" and "a take profit in R needs a stop loss". A configuration without SL in pips is now valid; whether an order can be built is decided when it is sent (frontend) and by the existing `POST /commands` risk checks (400/503).

### frontend
- `lib/quickOrders.ts`:
  - `slFromClick(config, presets)`: true when `config.lotsMode === 'risk_pct'` or the chosen preset has an enabled broker in `risk_pct`.
  - `buildQuickOrder` gains an optional `slPrice` in the request. With it the entry is ask/bid at market, `sl = slPrice`, the SL distance is `|entry − sl|` (its pips go into `plan.slPips`), the TP in R uses that distance; a buy with `sl ≥ bid` or a sell with `sl ≤ ask` returns an error.
  - `quickOrdersError(q, presets)`: the "needs a stop loss" rules apply only when not in SL-from-click mode.
- `features/chart/chartMenu.ts`: the context gets `slFromClick`. In that mode the quick section holds one item: `Quick buy · SL <price>` when the clicked price is below the bid, `Quick sell · SL <price>` when above the ask, nothing inside the spread; hint `<pips> pips · <preset or size>`. The Quick buy/sell at items are not built. Its handler sends `onQuickOrder(side, null, price)`.
- `ChartPage.tsx` / `ChartSlot.tsx`: compute `slFromClick` from the saved quick orders and presets and pass the SL price on to `buildQuickOrder`; `QuickOrderConfirm` already shows entry, SL, TP and lots.
- `features/settings/QuickOrdersSection.tsx`: in SL-from-click mode the stop-loss-in-pips input is disabled (value kept) with a `Hint` "SL from the chart click (Risk %)".

## Data flow
Right click → `buildChartMenu` (side by price vs bid/ask) → `buildQuickOrder({ slPrice })` → confirmation → `POST /commands` per broker with `sl` → backend risk sizing → EA.

## Mockup
https://claude.ai/artifact/SGJf6DZs4mNZYh2LKL3Lj9 — artboards: Chart menu · desktop (click below price), Chart menu · mobile (press above price), Settings › Quick orders · desktop, Settings › Quick orders · mobile.

## Risks
- A configuration with fixed lots, no preset in Risk % and a TP in R but no SL in pips now saves; the frontend still flags it on Save and `buildQuickOrder` refuses it.
- The EA ↔ backend contract does not change.
