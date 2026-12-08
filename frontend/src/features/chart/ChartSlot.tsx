import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { apiFetch, apiSend, isAbortError } from '../../lib/api';
import { useWs } from '../../lib/useWs';
import { subscribeResync } from '../../lib/ws';
import { useTickSubscription } from '../../lib/useTickSubscription';
import type { PriceAlert } from '../../lib/useAlerts';
import { ChartToolbar, type PositionsMode } from './ChartToolbar';
import { AlertActionBar } from './AlertActionBar';
import { LightweightChart, type ChartContextRequest, type ChartHandle, type DrawMode } from './LightweightChart';
import { ChartContextMenu } from './ChartContextMenu';
import { ConfirmPanel } from '../journal/ConfirmPanel';
import { buildChartMenu } from './chartMenu';
import { posKey } from '../journal/useLivePositions';
import { togglePin, usePinnedKeys } from '../../lib/pinnedPositions';
import type { CommandAction } from '../../lib/commands';
import type { NewAlert } from '../../lib/useAlerts';
import { buildQuickOrder, slFromClick, type QuickOrderPlan } from '../../lib/quickOrders';
import type { QuickOrderSetup } from '../../lib/useQuickOrders';
import { addToast } from '../../lib/toast';
import { errorMessage } from '../../lib/api';
import { ChartErrorBoundary } from './ChartErrorBoundary';
import type { PersistedDrawing, TrendlineAppearance } from './DrawingTools';
import type { MovingAverage } from './chart.types';
import type { EmaTradesSettings } from './emaTrades';
import { useEmaCrossTrades } from './useEmaCrossTrades';
import { useChartToolState, type ChartSide } from './useChartToolState';
import { isBuySide, type PnlMode, type Position } from '../journal/utils/position';
import { DrawingStylePanel } from './DrawingStylePanel';
import type { DrawingStyle, DrawingStyleTarget } from './DrawingTools';
import styles from './ChartSlot.module.css';

interface StyleEdit {
  target: DrawingStyleTarget;
  x: number;
  y: number;
  chartKey: string;
  setStyle: (id: string, patch: DrawingStyle) => void;
}

export type { ChartSide } from './useChartToolState';

interface ChartSlotProps {
  side: ChartSide;
  brokers: string[];
  symbols: string[];
  broker: string;
  symbol: string;
  brokerHidden: boolean;
  symbolHidden: boolean;
  onBrokerChange: (v: string) => void;
  onSymbolChange: (v: string) => void;
  timeframe: string;
  onTimeframeChange: (v: string) => void;
  positions: Position[];
  balance?: number;
  // Spec 052: the moving averages of a broker's template, minus those hidden on this device.
  averagesFor: (broker: string, timeframe: string) => MovingAverage[];
  trendlineAppearance: TrendlineAppearance;
  showSpread: boolean;
  pnlMode: PnlMode;
  emaTradesSettings: EmaTradesSettings;
  alerts: PriceAlert[];
  onMoveAlert: (id: number, price: number) => Promise<void>;
  onEditAlertPrice: (alert: PriceAlert) => void;
  onToggleAlert: (alert: PriceAlert) => void;
  onDeleteAlert: (alert: PriceAlert) => void;
  // Spec 052: the indicators button is about this slot's timeframe (the split view has two).
  onIndicators: (timeframe: string) => void;
  onFilters: () => void;
  onAlerts: () => void;
  alertsActive: boolean;
  alertsFlashing: boolean;
  onNewTrade: (timeframe: string, order?: { action: CommandAction; price: number }) => void;
  onCreateAlert: (alert: NewAlert) => Promise<unknown>;
  quickOrders: QuickOrderSetup | null;
  onQuickOrder: (symbol: string, plan: QuickOrderPlan) => void;
  onEditPosition: (ticket: number) => void;
  onClosePosition: (ticket: number) => void;
  onModifyPosition: (ticket: number, sl: number, tp: number) => void;
  onFullscreen: () => void;
  isFullscreen: boolean;
  splitAvailable?: boolean;
  splitActive?: boolean;
  onSplit?: () => void;
  onSplitLayouts?: () => void;
  splitLayoutsOpen?: boolean;
  linked?: boolean;
  onToggleLink?: () => void;
  // Spec 060: a linked pair this side's broker does not offer.
  symbolUnavailable?: boolean;
}

interface RawCandle {
  openTime: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

const POSITIONS_MODE_CYCLE: Record<PositionsMode, PositionsMode> = {
  none: 'all',
  all: 'buys',
  buys: 'sells',
  sells: 'none',
};

const TF_KEYS: Record<string, { time: string; open: string; high: string; low: string }> = {
  M5:  { time: 'm5_time',  open: 'm5_open',  high: 'm5_high',  low: 'm5_low'  },
  M15: { time: 'm15_time', open: 'm15_open', high: 'm15_high', low: 'm15_low' },
  H1:  { time: 'h1_time',  open: 'h1_open',  high: 'h1_high',  low: 'h1_low'  },
  H4:  { time: 'h4_time',  open: 'h4_open',  high: 'h4_high',  low: 'h4_low'  },
  D1:  { time: 'd1_time',  open: 'd1_open',  high: 'd1_high',  low: 'd1_low'  },
  W1:  { time: 'w1_time',  open: 'w1_open',  high: 'w1_high',  low: 'w1_low'  },
};

const RESYNC_LIMIT = 500;

const parseCandles = (data: RawCandle[]): Candle[] => {
  const parsed = data.map(c => ({
    time: Math.floor(new Date(c.openTime).getTime() / 1000),
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
  }));
  parsed.sort((a, b) => a.time - b.time);
  return parsed;
};

const sameCandle = (a: Candle, b: Candle): boolean =>
  a.time === b.time && a.open === b.open && a.high === b.high && a.low === b.low && a.close === b.close;

// Folds the latest candles from the server into the loaded ones. Without overlap the
// loaded history is dropped (older candles come back through load-more), so the series
// never keeps a hole. Returns `prev` itself when nothing changed, to skip the redraw.
const mergeLatest = (prev: Candle[], latest: Candle[]): Candle[] => {
  if (latest.length === 0) return prev;
  const from = latest[0].time;
  const to = latest[latest.length - 1].time;
  if (prev.length === 0 || prev[prev.length - 1].time < from) return latest;
  const merged = [...prev.filter(c => c.time < from), ...latest, ...prev.filter(c => c.time > to)];
  const unchanged = merged.length === prev.length && merged.every((c, i) => sameCandle(c, prev[i]));
  return unchanged ? prev : merged;
};

// The same block can be requested twice before the first one renders, so only candles
// older than the loaded ones are added.
const prependOlder = (prev: Candle[], older: Candle[]): Candle[] => {
  if (prev.length === 0) return prev;
  const fresh = older.filter(c => c.time < prev[0].time);
  return fresh.length === 0 ? prev : [...fresh, ...prev];
};

// One chart with everything bound to its own timeframe: candles, live candle,
// drawings, draw mode, lock, positions mode and the selected alert (spec 036).
export function ChartSlot({
  side, brokers, symbols, broker, symbol, brokerHidden, symbolHidden, onBrokerChange, onSymbolChange,
  timeframe, onTimeframeChange, positions, balance, averagesFor, trendlineAppearance, showSpread, pnlMode, emaTradesSettings,
  alerts, onMoveAlert, onEditAlertPrice, onToggleAlert, onDeleteAlert,
  onIndicators, onFilters, onAlerts, alertsActive, alertsFlashing,
  onNewTrade, onCreateAlert, quickOrders, onQuickOrder, onEditPosition, onClosePosition, onModifyPosition, onFullscreen, isFullscreen,
  splitAvailable, splitActive, onSplit, onSplitLayouts, splitLayoutsOpen, linked, onToggleLink, symbolUnavailable = false,
}: ChartSlotProps) {
  const emas = useMemo(() => averagesFor(broker, timeframe), [averagesFor, broker, timeframe]);
  const openIndicators = useCallback(() => onIndicators(timeframe), [onIndicators, timeframe]);
  const [candles, setCandles] = useState<Candle[]>([]);
  // Live candle: pushed into the chart through its handle, never slot state (spec 019).
  const chartRef = useRef<ChartHandle>(null);
  const liveCandleRef = useRef<Candle | null>(null);
  const [drawMode, setDrawMode] = useState<DrawMode | null>(null);
  // Lock, EMA cross trades overlay and Positions mode: remembered per side (spec 040).
  const { locked, setLocked, emaTradesOn, setEmaTradesOn, positionsMode, setPositionsMode } = useChartToolState(side);
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);
  const [menu, setMenu] = useState<ChartContextRequest | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const [styleEdit, setStyleEdit] = useState<StyleEdit | null>(null);
  const closeStyleEdit = useCallback(() => setStyleEdit(null), []);
  const chartKey = `${broker}|${symbol}|${timeframe}`;
  const [drawings, setDrawings] = useState<PersistedDrawing[] | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [chartLoading, setChartLoading] = useState(() => Boolean(broker && symbol));
  const isLoadingMoreRef = useRef(false);
  const loadMoreAcRef = useRef<AbortController | null>(null);
  const hasMoreRef = useRef(true);
  const candlesRef = useRef<Candle[]>([]);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { candlesRef.current = candles; }, [candles]);

  const chartAlerts = useMemo(
    () => alerts.map(a => ({ id: a.id, price: a.price, enabled: a.enabled, direction: a.direction })),
    [alerts],
  );
  const selectedAlert = selectedAlertId === null ? null : alerts.find(a => a.id === selectedAlertId) ?? null;
  // Spec 071: Del deletes the selected alert, as it does with a selected drawing.
  useEffect(() => {
    if (!selectedAlert || locked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      onDeleteAlert(selectedAlert);
      setSelectedAlertId(null);
      addToast('Alert deleted');
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedAlert, locked, onDeleteAlert]);
  const editAlertById = useCallback((id: number) => {
    const alert = alerts.find(a => a.id === id);
    if (alert) onEditAlertPrice(alert);
  }, [alerts, onEditAlertPrice]);

  // The live candle needs this slot's ticks (spec 041).
  useTickSubscription(broker, symbol);

  useWs(useCallback((msg: unknown) => {
    const m = msg as {
      type: string;
      broker: string;
      ticks?: ({ symbol: string } & Record<string, number>)[];
      symbol?: string;
      timeframe?: string;
      time?: number;
      open?: number;
      high?: number;
      low?: number;
      close?: number;
    };
    if (m.broker !== broker) return;

    // A candle closed on the tick stream (spec 025): merged like a REST row, so the
    // chart has it at the rollover instead of a poll later.
    if (m.type === 'candle') {
      if (m.symbol !== symbol || m.timeframe !== timeframe || m.time == null) return;
      const closed: Candle = { time: Math.floor(m.time), open: m.open ?? 0, high: m.high ?? 0, low: m.low ?? 0, close: m.close ?? 0 };
      setCandles(prev => {
        const idx = prev.findIndex(c => c.time === closed.time);
        if (idx !== -1) { const next = prev.slice(); next[idx] = closed; return next; }
        const next = [...prev, closed];
        return prev.length > 0 && prev[prev.length - 1].time > closed.time ? next.sort((a, b) => a.time - b.time) : next;
      });
      return;
    }

    if (m.type !== 'ticks' || !m.ticks) return;
    const keys = TF_KEYS[timeframe];
    if (!keys) return;
    const last = m.ticks.findLast((t) => t.symbol === symbol);
    // An older State EA sends no W1 fields (spec 091).
    if (!last || !Number.isFinite(last[keys.time])) return;
    const candle: Candle = {
      time: last[keys.time],
      open: last[keys.open],
      high: last[keys.high],
      low: last[keys.low],
      close: last.bid,
    };
    liveCandleRef.current = candle;
    chartRef.current?.updateLive(candle, last.ask);
  }, [broker, symbol, timeframe]));

  // Selection changed: reset everything bound to it during render, before the
  // loading effects below start their requests.
  const selectionKey = `${broker}|${symbol}|${timeframe}`;
  const [prevSelectionKey, setPrevSelectionKey] = useState(selectionKey);
  if (selectionKey !== prevSelectionKey) {
    setPrevSelectionKey(selectionKey);
    setCandles([]);
    setDrawings(null);
    setHasMore(true);
    setChartLoading(Boolean(broker && symbol));
  }

  useEffect(() => {
    if (!broker || !symbol) return;
    hasMoreRef.current = true;
    // Selection changed: drop the previous live candle before the new history loads.
    liveCandleRef.current = null;
    chartRef.current?.updateLive(null);
    const ac = new AbortController();
    apiFetch<RawCandle[]>(`/candles?broker=${encodeURIComponent(broker)}&symbol=${encodeURIComponent(symbol)}&tf=${timeframe}&limit=2000`, { signal: ac.signal })
      .then(data => {
        setCandles(parseCandles(data));
        // keep the chart covered one more frame so the new data paints before
        // we reveal it, avoiding the brief flash of stale/flat candles
        requestAnimationFrame(() => requestAnimationFrame(() => setChartLoading(false)));
      })
      .catch(err => { if (!isAbortError(err)) setChartLoading(false); });
    return () => { ac.abort(); loadMoreAcRef.current?.abort(); };
  }, [broker, symbol, timeframe]);

  // Candles closed while the WS was down or the page frozen never arrive as `candle`
  // messages: reload the latest ones so the chart has no hole before the live candle.
  useEffect(() => {
    if (!broker || !symbol) return;
    let ac: AbortController | null = null;
    const unsubscribe = subscribeResync(() => {
      if (candlesRef.current.length === 0) return;
      ac?.abort();
      ac = new AbortController();
      apiFetch<RawCandle[]>(`/candles?broker=${encodeURIComponent(broker)}&symbol=${encodeURIComponent(symbol)}&tf=${timeframe}&limit=${RESYNC_LIMIT}`, { signal: ac.signal })
        .then(data => setCandles(prev => (prev.length === 0 ? prev : mergeLatest(prev, parseCandles(data)))))
        .catch(() => {});
    });
    return () => { unsubscribe(); ac?.abort(); };
  }, [broker, symbol, timeframe]);

  useEffect(() => {
    if (!broker || !symbol) return;
    const params = new URLSearchParams({ broker, symbol, timeframe });
    const ac = new AbortController();
    apiFetch<{ items: PersistedDrawing[] }>(`/drawings?${params.toString()}`, { signal: ac.signal })
      .then(data => setDrawings(data.items ?? []))
      .catch(err => { if (!isAbortError(err)) setDrawings([]); });
    return () => ac.abort();
  }, [broker, symbol, timeframe]);

  const saveDrawings = useCallback((items: PersistedDrawing[]) => {
    if (!broker || !symbol) return;
    apiSend('/drawings', 'PUT', { broker, symbol, timeframe, items }).catch(() => {});
  }, [broker, symbol, timeframe]);

  const handleDrawingsChange = useCallback((items: PersistedDrawing[]) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveDrawings(items), 600);
  }, [saveDrawings]);

  const loadMoreCandles = useCallback(() => {
    if (isLoadingMoreRef.current || !hasMoreRef.current || !broker || !symbol) return;
    const oldest = candlesRef.current[0]?.time;
    if (!oldest) return;
    isLoadingMoreRef.current = true;
    const ac = new AbortController();
    loadMoreAcRef.current = ac;
    apiFetch<RawCandle[]>(`/candles?broker=${encodeURIComponent(broker)}&symbol=${encodeURIComponent(symbol)}&tf=${timeframe}&limit=500&before=${oldest}`, { signal: ac.signal })
      .then(data => {
        if (data.length === 0) { hasMoreRef.current = false; setHasMore(false); return; }
        const parsed = parseCandles(data);
        setCandles(prev => prependOlder(prev, parsed));
      })
      .catch(() => {})
      .finally(() => { isLoadingMoreRef.current = false; });
  }, [broker, symbol, timeframe]);

  const chartPositions = useMemo(() => {
    if (positionsMode === 'none') return [];
    return positions.filter(p =>
      p.symbol === symbol
      && (positionsMode === 'all' || (positionsMode === 'buys') === isBuySide(p.type)),
    );
  }, [positionsMode, positions, symbol]);

  const toggleDrawMode = useCallback((mode: DrawMode) => {
    setLocked(false);
    setDrawMode(prev => (prev === mode ? null : mode));
  }, [setLocked]);
  const toggleLock = useCallback(() => setLocked(prev => !prev), [setLocked]);
  const toggleEmaTrades = useCallback(() => setEmaTradesOn(prev => !prev), [setEmaTradesOn]);
  const lastClosedTime = candles.length > 0 ? candles[candles.length - 1].time : null;
  const emaCrossTrades = useEmaCrossTrades(emaTradesOn, broker, symbol, timeframe, emaTradesSettings, lastClosedTime);
  const clearDrawMode = useCallback(() => setDrawMode(null), []);
  const cyclePositions = useCallback(() => setPositionsMode(prev => POSITIONS_MODE_CYCLE[prev] ?? 'all'), [setPositionsMode]);
  // New Trade preselects the timeframe of the chart it was opened from (AC 7).
  const openNewTrade = useCallback(() => onNewTrade(timeframe), [onNewTrade, timeframe]);
  const [confirmClear, setConfirmClear] = useState<(() => void) | null>(null);
  const menuTicket = menu?.target?.kind === 'position' ? menu.target.ticket : null;
  const menuPosition = menuTicket !== null ? chartPositions.find(p => p.ticket === menuTicket) ?? null : null;
  const pinnedKeys = usePinnedKeys();
  const menuSections = menu ? buildChartMenu({
    symbol, request: menu, position: menuPosition, locked,
    quickOrders: quickOrders?.config ?? null,
    quickPresetName: quickOrders?.presets.find(p => p.id === quickOrders.config.mirrorPresetId)?.name ?? null,
    slFromClick: quickOrders ? slFromClick(quickOrders.config, quickOrders.presets) : false,
    pinned: menuTicket !== null && pinnedKeys.includes(posKey(broker, menuTicket)),
  }, {
    onOrderAt: (action, price) => onNewTrade(timeframe, { action, price }),
    onNewTrade: openNewTrade,
    onAlertAt: (price, direction) => {
      onCreateAlert({ broker, symbol, price, direction }).catch(err => addToast(errorMessage(err, 'Failed to create alert'), 'error'));
    },
    onEditPosition,
    onClosePosition,
    onModifyPosition,
    onTogglePin: ticket => togglePin(posKey(broker, ticket)),
    onClearDrawings: () => setConfirmClear(() => menu.clearDrawings),
    onStyleDrawing: target => setStyleEdit({ target, x: menu.x, y: menu.y, chartKey, setStyle: menu.setDrawingStyle }),
    onQuickOrder: (side, price, slPrice) => {
      if (!quickOrders || menu.bid === null || menu.ask === null) return;
      const result = buildQuickOrder(quickOrders.config, { side, broker, symbol, price, slPrice, bid: menu.bid, ask: menu.ask, presets: quickOrders.presets });
      if ('error' in result) addToast(result.error, 'error');
      else onQuickOrder(symbol, result.plan);
    },
  }) : [];

  return (
    <div className={styles.slot}>
      <ChartToolbar
        brokers={brokers}
        symbols={symbols}
        broker={broker}
        symbol={symbol}
        brokerHidden={brokerHidden}
        symbolHidden={symbolHidden}
        timeframe={timeframe}
        onBrokerChange={onBrokerChange}
        onSymbolChange={onSymbolChange}
        onTimeframeChange={onTimeframeChange}
        onIndicators={openIndicators}
        onFilters={onFilters}
        drawMode={drawMode}
        onDrawMode={toggleDrawMode}
        onAlerts={onAlerts}
        alertsActive={alertsActive}
        alertsFlashing={alertsFlashing}
        locked={locked}
        onToggleLock={toggleLock}
        emaTradesActive={emaTradesOn}
        onToggleEmaTrades={toggleEmaTrades}
        onPositions={cyclePositions}
        positionsMode={positionsMode}
        onFullscreen={onFullscreen}
        isFullscreen={isFullscreen}
        splitAvailable={splitAvailable}
        splitActive={splitActive}
        onSplit={onSplit}
        onSplitLayouts={onSplitLayouts}
        splitLayoutsOpen={splitLayoutsOpen}
        linked={linked}
        onToggleLink={onToggleLink}
      />
      <div className={styles.slotChart}>
        {symbolUnavailable
          ? <div className={styles.empty}>{broker.toUpperCase()} does not offer {symbol}</div>
          : broker && symbol
          ? <ChartErrorBoundary resetKey={`${broker}-${symbol}-${timeframe}`}>
              <LightweightChart ref={chartRef} candles={candles} broker={broker} symbol={symbol} timeframe={timeframe} onLoadMore={hasMore ? loadMoreCandles : undefined} emas={emas} drawMode={drawMode} onDrawDone={clearDrawMode} positions={chartPositions} onEditPosition={onEditPosition} onClosePosition={onClosePosition} onModifyPosition={onModifyPosition} initialDrawings={drawings ?? undefined} onDrawingsChange={handleDrawingsChange} trendlineAppearance={trendlineAppearance} accountBalance={balance} pnlMode={pnlMode} showSpread={showSpread} alerts={chartAlerts} onMoveAlert={onMoveAlert} onSelectAlert={setSelectedAlertId} onEditAlert={editAlertById} locked={locked} emaCrossTrades={emaCrossTrades} onContextMenu={setMenu} />
              {menu && <ChartContextMenu x={menu.x} y={menu.y} sections={menuSections} onClose={closeMenu} />}
              {styleEdit && styleEdit.chartKey === chartKey && !locked && (
                <DrawingStylePanel key={styleEdit.target.id} target={styleEdit.target} defaults={trendlineAppearance} x={styleEdit.x} y={styleEdit.y} onChange={patch => styleEdit.setStyle(styleEdit.target.id, patch)} onClose={closeStyleEdit} />
              )}
              {chartLoading && <div className={styles.chartLoadingOverlay} />}
              {selectedAlert && (
                <AlertActionBar alert={selectedAlert} onEditPrice={onEditAlertPrice} onToggle={onToggleAlert} onDelete={onDeleteAlert} />
              )}
            </ChartErrorBoundary>
          : <div className={styles.empty}>Select a broker and symbol</div>
        }
      </div>
      <ConfirmPanel
        open={confirmClear !== null}
        title="Clear all drawings"
        description={`Delete every drawing on ${symbol} ${timeframe}?`}
        confirmLabel="Clear all"
        onConfirm={() => { confirmClear?.(); setConfirmClear(null); }}
        onClose={() => setConfirmClear(null)}
      />
    </div>
  );
}
