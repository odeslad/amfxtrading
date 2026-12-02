import { asMirrorGroup, newCommandId, type Command, type CommandAction } from './commands';
import { orderTypeAt, type Side } from './orderType';
import { pipSize, pricePrecision } from '../features/journal/utils/position';

// Spec 054: the one quick order configuration used by the chart's context menu.
export type QuickLotsMode = 'fixed' | 'risk_pct';
export type QuickTpMode = 'pips' | 'r';

export interface QuickOrders {
  lotsMode: QuickLotsMode;
  size: number;
  slPips: number | null;
  tpMode: QuickTpMode | null;
  tp: number | null;
  mirrorPresetId: number | null;
}

export const DEFAULT_QUICK_ORDERS: QuickOrders = {
  lotsMode: 'fixed', size: 0.01, slPips: null, tpMode: null, tp: null, mirrorPresetId: null,
};

// Spec 070: an order sized by risk takes its stop loss from the chart click.
export function slFromClick(config: QuickOrders, presets: readonly QuickPreset[]): boolean {
  if (config.lotsMode === 'risk_pct') return true;
  const preset = config.mirrorPresetId !== null ? presets.find(p => p.id === config.mirrorPresetId) : undefined;
  return preset?.brokers.some(b => b.enabled && b.lotsMode === 'risk_pct') ?? false;
}

// The backend's rules plus the stop loss in pips, needed only when it does not come from the click.
export function quickOrdersError(q: QuickOrders | null, presets: readonly QuickPreset[]): string | null {
  if (q === null) return null;
  if (!(q.size > 0)) return 'Quick orders: the size must be greater than 0';
  if (q.slPips !== null && !(q.slPips > 0)) return 'Quick orders: the stop loss must be greater than 0';
  if (q.tpMode !== null && !(q.tp !== null && q.tp > 0)) return 'Quick orders: the take profit must be greater than 0';
  if (!slFromClick(q, presets) && q.tpMode === 'r' && q.slPips === null) return 'Quick orders: a take profit in R needs a stop loss';
  return null;
}

export interface QuickPresetBroker {
  broker: string;
  enabled: boolean;
  lotsMode: QuickLotsMode;
  lots: number;
}

export interface QuickPreset {
  id: number;
  name: string;
  brokers: QuickPresetBroker[];
}

export interface QuickOrderRequest {
  side: Side;
  broker: string;
  symbol: string;
  price: number | null;      // null = at market
  slPrice?: number;          // spec 070: the clicked stop loss, at market only
  bid: number;
  ask: number;
  presets: QuickPreset[];
}

export interface QuickOrderPlan {
  action: CommandAction;
  entry: number;
  sl: number;
  tp: number;
  slPips: number | null;
  tpLabel: string | null;
  presetName: string | null;
  targets: Array<{ broker: string; lots: number; lotsMode: QuickLotsMode }>;
  commands: Command[];
}

export type QuickOrderResult = { plan: QuickOrderPlan } | { error: string };

// The commands a quick order sends, as New Trade would: one per enabled preset broker with
// its own size, or the chart's broker with the configured size. SL/TP are measured from the
// entry: the clicked price for a pending order, ask/bid at market.
export function buildQuickOrder(config: QuickOrders, req: QuickOrderRequest): QuickOrderResult {
  const { side, symbol, bid, ask } = req;
  const buy = side === 'buy';
  const precision = pricePrecision(symbol);
  const round = (v: number) => Number(v.toFixed(precision));
  const entry = req.price ?? (buy ? ask : bid);
  if (!Number.isFinite(entry) || entry <= 0) return { error: 'No live price for this symbol' };
  const action: CommandAction = req.price === null ? side : orderTypeAt(side, req.price, bid, ask);

  const clicked = req.slPrice;
  if (clicked !== undefined && (buy ? clicked >= bid : clicked <= ask)) {
    return { error: `The stop loss must be ${buy ? 'below the bid' : 'above the ask'}` };
  }
  const slDistance = clicked !== undefined
    ? Math.abs(entry - clicked)
    : config.slPips !== null ? config.slPips * pipSize(symbol) : null;
  const sl = clicked !== undefined
    ? round(clicked)
    : slDistance !== null ? round(buy ? entry - slDistance : entry + slDistance) : 0;
  const slPips = clicked !== undefined && slDistance !== null
    ? Number((slDistance / pipSize(symbol)).toFixed(1))
    : config.slPips;
  let tp = 0;
  let tpLabel: string | null = null;
  if (config.tpMode !== null && config.tp !== null) {
    const distance = config.tpMode === 'pips' ? config.tp * pipSize(symbol) : (slDistance ?? 0) * config.tp;
    tp = distance > 0 ? round(buy ? entry + distance : entry - distance) : 0;
    tpLabel = config.tpMode === 'pips' ? `${config.tp} p` : `${config.tp}R`;
  }

  const preset = config.mirrorPresetId !== null ? req.presets.find(p => p.id === config.mirrorPresetId) ?? null : null;
  const targets = preset
    ? preset.brokers.filter(b => b.enabled).map(b => ({ broker: b.broker, lots: b.lots, lotsMode: b.lotsMode }))
    : [{ broker: req.broker, lots: config.size, lotsMode: config.lotsMode }];
  if (targets.length === 0) return { error: `Preset "${preset?.name}" has no enabled broker` };
  if (sl === 0 && targets.some(t => t.lotsMode === 'risk_pct')) return { error: 'Risk % sizing needs a stop loss: right click at the stop loss level' };

  const commands: Command[] = asMirrorGroup(targets.map(t => ({
    id: newCommandId(), action, broker: t.broker, symbol: symbol.toUpperCase(), lots: t.lots, lotsMode: t.lotsMode, sl, tp,
    ...(req.price !== null ? { price: round(req.price) } : {}),
  })));
  return { plan: { action, entry: round(entry), sl, tp, slPips, tpLabel, presetName: preset?.name ?? null, targets, commands } };
}
