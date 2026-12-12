import { useEffect, useRef } from 'react';
import {
  CandlestickSeries, createChart, createSeriesMarkers, LineSeries, LineStyle, TickMarkType,
  type SeriesMarker, type Time,
} from 'lightweight-charts';
import type { SwingExit, SwingTrade } from './useSwingTrades';
import { emaLine, secondsOf, sessionStarts, tpPrice, type ChartCandle, type LinePoint } from './swingChartMath';
import { pricePrecision } from './swingFormat';
import styles from './SwingTradePanel.module.css';

interface SwingTradeChartProps {
  trade: SwingTrade;
  candles: ChartCandle[];
  fast: number;
  slow: number;
}

// Candle times run 1 h ahead of broker time; only the labels shift, as on the chart page.
const DISPLAY_TIME_SHIFT_SEC = 3600;

// lightweight-charts paints on a canvas and cannot read CSS variables: the design-system colours by value.
const COLOR = {
  bg: '#0d0d0d', text: '#666666', border: 'rgba(255,255,255,0.08)', wick: 'rgba(255,255,255,0.8)',
  green: '#4caf84', red: '#e05c5c', gold: '#c8a840', orange: '#f5a623', blue: '#3a7bd5', muted: '#8a8a8a',
  session: 'rgba(255,255,255,0.30)', week: 'rgba(255,255,255,0.55)',
};
const EXIT_COLOR: Record<SwingExit, string> = { stop: COLOR.red, tp: COLOR.green, ema: COLOR.gold };

const two = (n: number): string => String(n).padStart(2, '0');
const shifted = (time: number): Date => new Date((time - DISPLAY_TIME_SHIFT_SEC) * 1000);
const toLine = (points: LinePoint[]) => points.map(p => ({ time: p.time as Time, value: p.value }));

// The candle a trade time falls on: the last one opening at or before it.
const candleAt = (candles: ChartCandle[], sec: number): number | null => {
  const found = candles.filter(c => c.time <= sec).at(-1);
  return found ? found.time : null;
};

function markersOf(trade: SwingTrade, candles: ChartCandle[]): SeriesMarker<Time>[] {
  const buy = trade.direction === 'buy';
  const markers: SeriesMarker<Time>[] = [];
  const entry = candleAt(candles, secondsOf(trade.entryAt));
  if (entry !== null) {
    markers.push({ time: entry as Time, position: buy ? 'belowBar' : 'aboveBar', color: buy ? COLOR.green : COLOR.red, shape: buy ? 'arrowUp' : 'arrowDown', size: 1 });
  }
  const exit = trade.exitAt ? candleAt(candles, secondsOf(trade.exitAt)) : null;
  if (exit !== null && trade.exitReason) {
    markers.push({ time: exit as Time, position: buy ? 'aboveBar' : 'belowBar', color: EXIT_COLOR[trade.exitReason], shape: buy ? 'arrowDown' : 'arrowUp', size: 1 });
  }
  return markers.sort((a, b) => (a.time as number) - (b.time as number));
}

// Spec 100: a read-only H1 chart of one swing trade with the strategy's EMAs and its levels.
export function SwingTradeChart({ trade, candles, fast, slow }: SwingTradeChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const { symbol, direction, entryAt, entryPrice, stop, tp, exitAt, exitReason } = trade;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || candles.length === 0) return;
    const levels: SwingTrade = { ...trade, direction, entryAt, entryPrice, stop, tp, exitAt, exitReason };
    const chart = createChart(container, {
      autoSize: true,
      layout: { background: { color: COLOR.bg }, textColor: COLOR.text, fontFamily: "'DM Mono', monospace", fontSize: 10 },
      localization: {
        timeFormatter: (time: number) => {
          const d = shifted(time);
          return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
        },
      },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      rightPriceScale: { borderColor: COLOR.border },
      timeScale: {
        borderColor: COLOR.border,
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (time: number, type: TickMarkType) => {
          const d = shifted(time);
          if (type === TickMarkType.Year) return String(d.getUTCFullYear());
          if (type === TickMarkType.Month) return d.toLocaleString('en', { month: 'short', timeZone: 'UTC' });
          if (type === TickMarkType.DayOfMonth) return String(d.getUTCDate());
          return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
        },
      },
    });

    const precision = pricePrecision(symbol);
    const priceFormat = { type: 'price' as const, precision, minMove: Math.pow(10, -precision) };
    const series = chart.addSeries(CandlestickSeries, {
      priceFormat,
      upColor: COLOR.green, downColor: COLOR.red,
      borderUpColor: COLOR.wick, borderDownColor: COLOR.wick, wickUpColor: COLOR.wick, wickDownColor: COLOR.wick,
      priceLineVisible: false, lastValueVisible: false,
    });
    series.setData(candles.map(c => ({ ...c, time: c.time as Time })));

    for (const [period, color] of [[fast, COLOR.orange], [slow, COLOR.blue]] as const) {
      const line = chart.addSeries(LineSeries, { color, lineWidth: 1, priceFormat, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      line.setData(toLine(emaLine(candles, period)));
    }

    const level = (price: number, color: string, title: string) =>
      series.createPriceLine({ price, color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title });
    level(levels.stop, COLOR.red, 'STOP');
    level(levels.entryPrice, COLOR.muted, 'ENTRY');
    const target = tpPrice(levels);
    if (target !== null) level(target, COLOR.green, `TP ${levels.tp}R`);

    createSeriesMarkers(series, markersOf(levels, candles));

    // The day separators of the chart page: a dotted line on the first candle of each session.
    const starts = sessionStarts(candles);
    const drawSessions = () => {
      const overlay = overlayRef.current;
      const ctx = overlay?.getContext('2d');
      if (!overlay || !ctx) return;
      const ratio = window.devicePixelRatio || 1;
      overlay.width = Math.round(overlay.clientWidth * ratio);
      overlay.height = Math.round(overlay.clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const scale = chart.timeScale();
      const bottom = overlay.clientHeight - scale.height();
      ctx.beginPath();
      ctx.rect(0, 0, scale.width(), bottom);
      ctx.clip();
      ctx.lineWidth = 1;
      ctx.setLineDash([1, 3]);
      for (const { time, weekly } of starts) {
        const x = scale.timeToCoordinate(time as Time);
        if (x === null) continue;
        const px = Math.round(x) + 0.5;
        ctx.strokeStyle = weekly ? COLOR.week : COLOR.session;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, bottom);
        ctx.stroke();
      }
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(drawSessions);
    chart.timeScale().subscribeSizeChange(drawSessions);
    chart.timeScale().fitContent();
    const firstDraw = requestAnimationFrame(drawSessions);
    return () => {
      cancelAnimationFrame(firstDraw);
      chart.remove();
    };
    // The trade's live R changes every second: only its levels redraw the chart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles, fast, slow, symbol, direction, entryAt, entryPrice, stop, tp, exitAt, exitReason]);

  return (
    <div className={styles.chart} role="img" aria-label={`H1 chart of the ${trade.symbol} trade`}>
      <div ref={containerRef} className={styles.chartCanvas} />
      <canvas ref={overlayRef} className={styles.chartOverlay} />
      <span className={styles.chartLegend}>
        <span className={styles.emaFast}>EMA {fast}</span> · <span className={styles.emaSlow}>EMA {slow}</span>
      </span>
    </div>
  );
}
