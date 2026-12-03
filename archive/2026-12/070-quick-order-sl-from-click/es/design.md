# 070 — Órdenes rápidas: stop loss desde el clic del gráfico · Diseño

## Enfoque
La regla "esta orden rápida toma el SL del clic" vive en una sola función del frontend y gobierna el menú, el plan de la orden y el formulario de Settings. El backend solo deja de exigir un stop loss en pips con Risk %, porque con la configuración guardada no sabe cómo dimensiona el preset. Los lotes por riesgo los sigue calculando el backend desde el SL de cada comando, como en New Trade.

## Por capa

### backend
- `routes/quick-orders.ts` `parseQuickOrders`: quitar las reglas "risk % sizing needs a stop loss" y "a take profit in R needs a stop loss". Una configuración sin SL en pips pasa a ser válida; si una orden se puede construir lo decide el frontend al enviarla y las comprobaciones de riesgo de `POST /commands` (400/503).

### frontend
- `lib/quickOrders.ts`:
  - `slFromClick(config, presets)`: cierto si `config.lotsMode === 'risk_pct'` o el preset elegido tiene un broker activo en `risk_pct`.
  - `buildQuickOrder` admite un `slPrice` opcional. Con él la entrada es ask/bid a mercado, `sl = slPrice`, la distancia al SL es `|entrada − sl|` (sus pips van a `plan.slPips`) y el TP en R usa esa distancia; una compra con `sl ≥ bid` o una venta con `sl ≤ ask` devuelve error.
  - `quickOrdersError(q, presets)`: las reglas de "necesita stop loss" solo se aplican fuera del modo SL del clic.
- `features/chart/chartMenu.ts`: el contexto recibe `slFromClick`. En ese modo la sección rápida tiene una sola opción: `Quick buy · SL <precio>` si el clic está por debajo del bid, `Quick sell · SL <precio>` si está por encima del ask, nada dentro del spread; pista `<pips> pips · <preset o tamaño>`. No se construyen Quick buy/sell at. Su handler envía `onQuickOrder(side, null, price)`.
- `ChartPage.tsx` / `ChartSlot.tsx`: calculan `slFromClick` con las órdenes rápidas y presets guardados y pasan el precio del SL a `buildQuickOrder`; `QuickOrderConfirm` ya muestra entrada, SL, TP y lotes.
- `features/settings/QuickOrdersSection.tsx`: en modo SL del clic el campo de stop loss en pips queda deshabilitado (conserva su valor) con un `Hint` "SL from the chart click (Risk %)".

## Flujo de datos
Clic derecho → `buildChartMenu` (lado según precio frente a bid/ask) → `buildQuickOrder({ slPrice })` → confirmación → `POST /commands` por broker con `sl` → cálculo por riesgo del backend → EA.

## Maqueta
https://claude.ai/artifact/SGJf6DZs4mNZYh2LKL3Lj9 — artboards: Chart menu · desktop (clic bajo el precio), Chart menu · mobile (pulsación sobre el precio), Settings › Quick orders · desktop, Settings › Quick orders · mobile.

## Riesgos
- Una configuración con lotes fijos, sin preset en Risk % y TP en R sin SL en pips ahora se guarda; el frontend la sigue marcando al guardar y `buildQuickOrder` la rechaza.
- El contrato EA ↔ backend no cambia.
