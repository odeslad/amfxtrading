import { useMemo, useState } from 'react';
import { ConfirmDialog, EmptyState, IconButton, Loading, Segmented, type SegmentOption } from '../../shared/ui';
import { IconIndicators, IconRect, IconRuler, IconSplit, IconTrendline } from '../../shared/ui/icons';
import { LightweightChart, type ChartContextRequest, type DrawMode, type PositionLine } from '../chart/LightweightChart';
import { ChartContextMenu, type MenuItem, type MenuSection } from '../chart/ChartContextMenu';
import { DrawingStylePanel } from '../chart/DrawingStylePanel';
import type { DrawingStyle, DrawingStyleTarget, PersistedDrawing, TrendlineAppearance } from '../chart/DrawingTools';
import { ChartErrorBoundary } from '../chart/ChartErrorBoundary';
import type { Candle } from '../chart/candles';
import type { MovingAverage } from '../chart/chart.types';
import { isPending, type Position } from '../journal/utils/position';
import { orderKind, type Side } from './backtestPositions';
import { candlesAtInstant } from './replayCandles';
import { useReplayCandles } from './useReplayCandles';
import styles from './BacktestChart.module.css';

interface BacktestChartProps {
  broker: string;
  symbol: string;
  timeframe: string;
  onTimeframeChange: (timeframe: string) => void;
  sessionId: number;
  instant: number;
  stepCandles: Candle[];
  stepTimeframe: string;
  averages: MovingAverage[];
  onIndicators: (timeframe: string) => void;
  splitOn: boolean;
  onToggleSplit: () => void;
  positions: Position[];
  positionLabel: (position: Position, line: PositionLine, price: number) => string;
  onModifyPosition: (ticket: number, sl: number, tp: number) => boolean;
  onEditPosition: (ticket: number) => void;
  onClosePosition: (ticket: number) => void;
  onMovePendingEntry: (ticket: number, price: number) => boolean;
  // The price and the spread of the instant; null when positions cannot be opened.
  quote: { bid: number; spread: number } | null;
  // Opens the form: at the current price, or as a pending order at the price given.
  onTrade: (side: Side, entry?: number) => void;
  // The drawings of the session live in the page, by pair and timeframe; they never reach the backend.
  loadDrawings: (key: string) => PersistedDrawing[];
  saveDrawings: (key: string, items: PersistedDrawing[]) => void;
  trendlineAppearance: TrendlineAppearance;
}

// The chart redraws every candle it is given on each step, so it gets the most recent ones
// only; scrolling back to its first candle asks for more.
const CHART_CANDLES = 1500;
// The first candle given moves in jumps of this size, so a step does not shift the whole set.
const CHART_CANDLES_JUMP = 500;

type DrawTool = Extract<DrawMode, 'line' | 'rect' | 'ruler'>;

interface StyleEdit {
  target: DrawingStyleTarget;
  x: number;
  y: number;
  setStyle: (id: string, patch: DrawingStyle) => void;
}

interface ReplayCanvasProps extends Pick<BacktestChartProps,
  'broker' | 'symbol' | 'timeframe' | 'averages' | 'positions' | 'positionLabel' | 'onModifyPosition' | 'onEditPosition'
  | 'onClosePosition' | 'onMovePendingEntry' | 'quote' | 'onTrade' | 'loadDrawings' | 'saveDrawings' | 'trendlineAppearance'> {
  candles: Candle[];
  onLoadMore?: () => void;
  drawMode: DrawTool | null;
  onDrawDone: () => void;
}

// Mounted again for each date and timeframe: it starts from the drawings kept for that pair and timeframe.
function ReplayCanvas({
  broker, symbol, timeframe, averages, positions, positionLabel, onModifyPosition, onEditPosition, onClosePosition,
  onMovePendingEntry, quote, onTrade, loadDrawings, saveDrawings, trendlineAppearance, candles, onLoadMore, drawMode, onDrawDone,
}: ReplayCanvasProps) {
  const drawingsKey = `${symbol}|${timeframe}`;
  const [initialDrawings] = useState(() => loadDrawings(drawingsKey));
  const [menu, setMenu] = useState<ChartContextRequest | null>(null);
  const [styleEdit, setStyleEdit] = useState<StyleEdit | null>(null);
  const [confirmClear, setConfirmClear] = useState<(() => void) | null>(null);
  const [depth, setDepth] = useState(CHART_CANDLES);
  const start = Math.floor(Math.max(0, candles.length - depth) / CHART_CANDLES_JUMP) * CHART_CANDLES_JUMP;
  const drawn = useMemo(() => (start === 0 ? candles : candles.slice(start)), [candles, start]);
  const loadMore = () => {
    if (start > 0) setDepth(prev => prev + CHART_CANDLES);
    else onLoadMore?.();
  };

  const menuSections = ((): MenuSection[] => {
    if (!menu) return [];
    const ticket = menu.target?.kind === 'position' ? menu.target.ticket : null;
    const target = ticket !== null && ticket > 0 ? positions.find(p => p.ticket === ticket) ?? null : null;
    const waiting = target !== null && isPending(target.type);
    const drawingId = menu.target?.kind === 'drawing' ? menu.target.id : menu.selectedDrawingId;
    const styleTarget = drawingId ? menu.getDrawingStyle(drawingId) : null;
    const { price } = menu;
    const kindAt = (side: Side): string => (quote ? `${side} ${orderKind(side, price, quote.bid, quote.spread)}` : '');
    const trade: MenuItem[] = !quote ? [] : [
      { key: 'buy', label: 'Buy', hint: 'market', tone: 'buy', onSelect: () => onTrade('buy') },
      { key: 'sell', label: 'Sell', hint: 'market', tone: 'sell', onSelect: () => onTrade('sell') },
      { key: 'buy-at', label: `Buy at ${price}…`, hint: kindAt('buy'), tone: 'buy', onSelect: () => onTrade('buy', price) },
      { key: 'sell-at', label: `Sell at ${price}…`, hint: kindAt('sell'), tone: 'sell', onSelect: () => onTrade('sell', price) },
    ];
    const position: MenuItem[] = !target ? [] : [
      { key: 'edit', label: waiting ? 'Edit order…' : 'Edit position…', onSelect: () => onEditPosition(target.ticket) },
      { key: 'close', label: waiting ? 'Cancel order' : 'Close position', tone: 'danger', onSelect: () => onClosePosition(target.ticket) },
    ];
    const drawings: MenuItem[] = [
      ...(styleTarget ? [{
        key: 'style-drawing', label: 'Style…', hint: 'colour · width · style',
        onSelect: () => setStyleEdit({ target: styleTarget, x: menu.x, y: menu.y, setStyle: menu.setDrawingStyle }),
      }] : []),
      ...(drawingId ? [{
        key: 'delete-drawing', label: menu.target?.kind === 'drawing' ? 'Delete drawing' : 'Delete selected drawing', hint: 'Del',
        tone: 'danger' as const, onSelect: () => menu.deleteDrawing(drawingId),
      }] : []),
      ...(menu.drawingCount > 0 ? [{
        key: 'clear-drawings', label: 'Clear all drawings…', hint: String(menu.drawingCount),
        tone: 'danger' as const, onSelect: () => setConfirmClear(() => menu.clearDrawings),
      }] : []),
    ];
    return [
      { key: 'position', items: position },
      { key: 'trade', title: `${symbol} · ${price}`, items: trade },
      { key: 'drawings', items: drawings },
    ].filter(section => section.items.length > 0);
  })();

  return (
    <>
      <LightweightChart
        candles={drawn}
        broker={broker}
        symbol={symbol}
        timeframe={timeframe}
        onLoadMore={start > 0 || onLoadMore ? loadMore : undefined}
        emas={averages}
        followEnd
        endGapRatio={0.3}
        positions={positions}
        positionLabel={positionLabel}
        onModifyPosition={onModifyPosition}
        onEditPosition={onEditPosition}
        onClosePosition={onClosePosition}
        onMovePendingEntry={onMovePendingEntry}
        drawMode={drawMode}
        onDrawDone={onDrawDone}
        initialDrawings={initialDrawings}
        onDrawingsChange={items => saveDrawings(drawingsKey, items)}
        trendlineAppearance={trendlineAppearance}
        onContextMenu={setMenu}
      />
      {menu && menuSections.length > 0 && (
        <ChartContextMenu x={menu.x} y={menu.y} sections={menuSections} onClose={() => setMenu(null)} />
      )}
      {styleEdit && (
        <DrawingStylePanel
          key={styleEdit.target.id}
          target={styleEdit.target}
          defaults={trendlineAppearance}
          x={styleEdit.x}
          y={styleEdit.y}
          onChange={patch => styleEdit.setStyle(styleEdit.target.id, patch)}
          onClose={() => setStyleEdit(null)}
        />
      )}
      <ConfirmDialog
        open={confirmClear !== null}
        title="Clear all drawings?"
        description={`Every drawing of ${symbol} on ${timeframe} is deleted.`}
        confirmLabel="Clear"
        onConfirm={() => { confirmClear?.(); setConfirmClear(null); }}
        onCancel={() => setConfirmClear(null)}
      />
    </>
  );
}

const CHART_TIMEFRAMES = ['M5', 'M15', 'H1', 'H4', 'D1', 'W1'];
const TIMEFRAME_OPTIONS: SegmentOption<string>[] = CHART_TIMEFRAMES.map(tf => ({ value: tf, label: tf }));

export function BacktestChart({
  broker, symbol, timeframe, onTimeframeChange, sessionId, instant, stepCandles, stepTimeframe, averages, onIndicators, splitOn, onToggleSplit,
  positions, positionLabel, onModifyPosition, onEditPosition, onClosePosition, onMovePendingEntry, quote, onTrade, loadDrawings, saveDrawings, trendlineAppearance,
}: BacktestChartProps) {
  const [drawMode, setDrawMode] = useState<DrawTool | null>(null);
  const toggleDraw = (tool: DrawTool) => setDrawMode(prev => (prev === tool ? null : tool));
  const stored = useReplayCandles(broker, symbol, timeframe, sessionId, instant);
  const shown = useMemo(
    () => candlesAtInstant(stored.candles, timeframe, stepCandles, stepTimeframe, instant),
    [stored.candles, timeframe, stepCandles, stepTimeframe, instant],
  );

  return (
    <section className={styles.slot} aria-label={`${symbol} ${timeframe}`}>
      <div className={styles.toolbar}>
        <Segmented options={TIMEFRAME_OPTIONS} value={timeframe} onChange={onTimeframeChange} label="Timeframe" size="sm" />
        <div className={styles.actions}>
          <IconButton
            icon={<IconTrendline size={16} />}
            label="Draw a line"
            tone={drawMode === 'line' ? 'active' : 'neutral'}
            aria-pressed={drawMode === 'line'}
            onClick={() => toggleDraw('line')}
          />
          <IconButton
            icon={<IconRect size={16} />}
            label="Draw a rectangle"
            tone={drawMode === 'rect' ? 'active' : 'neutral'}
            aria-pressed={drawMode === 'rect'}
            onClick={() => toggleDraw('rect')}
          />
          <IconButton
            icon={<IconRuler size={16} />}
            label="Pip ruler"
            tone={drawMode === 'ruler' ? 'active' : 'neutral'}
            aria-pressed={drawMode === 'ruler'}
            onClick={() => toggleDraw('ruler')}
          />
          <IconButton icon={<IconIndicators size={16} />} label="Moving averages" onClick={() => onIndicators(timeframe)} />
          <IconButton
            icon={<IconSplit size={16} />}
            label={splitOn ? 'Close the second chart' : 'Open a second chart'}
            tone={splitOn ? 'active' : 'neutral'}
            aria-pressed={splitOn}
            onClick={onToggleSplit}
          />
        </div>
      </div>
      <div className={styles.chart}>
        {!stored.loaded && <Loading />}
        {stored.loaded && shown.length === 0 && (
          <EmptyState>No {timeframe} candles of {symbol} on this date</EmptyState>
        )}
        {stored.loaded && shown.length > 0 && (
          <ChartErrorBoundary resetKey={`${broker}-${symbol}-${timeframe}-${sessionId}`}>
            <ReplayCanvas
              key={`${sessionId}|${symbol}|${timeframe}`}
              candles={shown}
              broker={broker}
              symbol={symbol}
              timeframe={timeframe}
              onLoadMore={stored.hasOlder ? stored.loadOlder : undefined}
              averages={averages}
              positions={positions}
              positionLabel={positionLabel}
              onModifyPosition={onModifyPosition}
              onEditPosition={onEditPosition}
              onClosePosition={onClosePosition}
              onMovePendingEntry={onMovePendingEntry}
              quote={quote}
              onTrade={onTrade}
              loadDrawings={loadDrawings}
              saveDrawings={saveDrawings}
              trendlineAppearance={trendlineAppearance}
              drawMode={drawMode}
              onDrawDone={() => setDrawMode(null)}
            />
          </ChartErrorBoundary>
        )}
      </div>
    </section>
  );
}
