import { useMemo } from 'react';
import { EmptyState, IconButton, Loading, Segmented, type SegmentOption } from '../../shared/ui';
import { IconIndicators, IconSplit } from '../../shared/ui/icons';
import { LightweightChart, type PositionLine } from '../chart/LightweightChart';
import { ChartErrorBoundary } from '../chart/ChartErrorBoundary';
import type { Candle } from '../chart/candles';
import type { MovingAverage } from '../chart/chart.types';
import type { Position } from '../journal/utils/position';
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
}

const CHART_TIMEFRAMES = ['M5', 'M15', 'H1', 'H4', 'D1', 'W1'];
const TIMEFRAME_OPTIONS: SegmentOption<string>[] = CHART_TIMEFRAMES.map(tf => ({ value: tf, label: tf }));

export function BacktestChart({
  broker, symbol, timeframe, onTimeframeChange, sessionId, instant, stepCandles, stepTimeframe, averages, onIndicators, splitOn, onToggleSplit,
  positions, positionLabel, onModifyPosition, onEditPosition, onClosePosition,
}: BacktestChartProps) {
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
            <LightweightChart
              key={`${sessionId}|${timeframe}`}
              candles={shown}
              broker={broker}
              symbol={symbol}
              timeframe={timeframe}
              onLoadMore={stored.hasOlder ? stored.loadOlder : undefined}
              emas={averages}
              followEnd
              positions={positions}
              positionLabel={positionLabel}
              onModifyPosition={onModifyPosition}
              onEditPosition={onEditPosition}
              onClosePosition={onClosePosition}
            />
          </ChartErrorBoundary>
        )}
      </div>
    </section>
  );
}
