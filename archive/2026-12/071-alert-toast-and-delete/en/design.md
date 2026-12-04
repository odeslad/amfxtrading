# 071 — Alerts: on-screen notice and delete with Del · Design

## Approach
Frontend only. The WS messages `alert` (`broker`, `symbol`, `price`, `direction`) and `ema_alert` (`broker`, `symbol`, `timeframe`, `direction`) already reach only their owner and already carry what the notice shows; AppLayout already listens to them for the sound. A new shared piece draws persistent notices with actions; the chart already selects alert lines and already has the delete call, so Del only needs a key handler.

## Per layer

### frontend
- `lib/alertNotices.ts` (new): a small store like `lib/toast.ts` (`addAlertNotice`, `closeAlertNotice`, `subscribeAlertNotices`), no timer; a notice holds its text, its kind (price / cross) and the chart target (`broker`, `symbol`, `timeframe?`).
- `shared/ui/AlertNotices/` (new shared component, added to the `/dev/ui` catalogue): stack at the bottom right, newest on top, each with title, text, Close and View, design-system variables only (orange top accent, `--surface2`, `--shadow-menu`, sm buttons). Hidden at `max-width: 768px`.
- `app/layout/AppLayout.tsx`: on `alert` / `ema_alert`, besides the sound, adds a notice when `matchMedia('(min-width: 769px)')` matches; renders `<AlertNotices>` next to `<Toaster>`. View navigates to `/chart?broker=…&symbol=…[&timeframe=…]` and closes the notice.
- `features/chart/ChartPage.tsx`: today the URL parameters are read only on mount; an effect also applies them when they change while the chart is open (left chart), then clears them as today.
- `features/chart/ChartSlot.tsx`: a `keydown` listener while an alert is selected and the chart is not locked: Delete (and Backspace, as for drawings) outside an input deletes it with the existing `onDeleteAlert`, clears the selection and shows `addToast('Alert deleted')`.

## Data flow
Backend fires → WS `alert` / `ema_alert` to the owner → AppLayout: sound + notice (desktop) → View → `/chart?…` → ChartPage selects broker / symbol / timeframe.

## Mockup
https://claude.ai/artifact/W3BfGE7PPb9iYYwSyNe18f — artboards: Alert notices · desktop (any screen), Mobile · no notice, Chart · selected alert + Del.

## Risks
- Drawings handle Del themselves (`DrawingTools.onKeyDown`). Clicking an alert already deselects the drawing, but clicking a drawing while an alert is selected leaves the alert selected (the drawing consumes the click), so one key would delete both. Fix in task 2: `LightweightChart` clears the selected level when a drawing becomes selected.
- No backend, DB or EA change; the WS contract does not change.
