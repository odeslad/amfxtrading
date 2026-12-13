import type { ReactNode } from 'react';
import { EmptyState, Loading, SidePanel } from '../../shared/ui';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { pipSize } from '../journal/utils/position';
import { targetLabel } from '../engine/engineOptions';
import { rText } from '../watchlist/watchlistFormat';
import type { SwingTrade } from './useSwingTrades';
import { useSwingCandles } from './useSwingCandles';
import { SwingTradeChart } from './SwingTradeChart';
import { tpPrice } from './swingChartMath';
import { maeText, mfeText, priceText, stampText } from './swingFormat';
import styles from './SwingTradePanel.module.css';

interface SwingTradePanelProps {
  trade: SwingTrade;
  h1Fast: number;
  h1Slow: number;
  onClose: () => void;
}

function Fact({ label, detail, children }: { label: string; detail?: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt className={styles.factLabel}>{label}</dt>
      <dd className={styles.factDetail}>{detail}</dd>
      <dd className={styles.factValue}>{children}</dd>
    </div>
  );
}

const DEFAULT_WIDTH = 420;

const signClass = (r: number | null): string | undefined => (r === null || r === 0 ? undefined : r > 0 ? styles.up : styles.down);

// Spec 100: one swing trade, its H1 chart and its numbers. Docked beside the tables on desktop,
// a bottom sheet of half the screen on mobile.
export function SwingTradePanel({ trade, h1Fast, h1Slow, onClose }: SwingTradePanelProps) {
  const { candles, history, loading, failed } = useSwingCandles(trade);
  const [width, setWidth] = useLocalStorage('swing.panelWidth', DEFAULT_WIDTH);
  const price = (value: number): string => priceText(trade.symbol, value);
  const riskPips = Math.abs(trade.entryPrice - trade.stop) / pipSize(trade.symbol);
  const target = tpPrice(trade);
  const sideClass = trade.direction === 'buy' ? styles.up : styles.down;

  const title = (
    <span className={styles.title}>
      <span className={styles.pair}>{trade.symbol}</span>
      <span className={styles.broker}>{trade.broker.toUpperCase()} · H1</span>
      <span className={sideClass}>{trade.direction.toUpperCase()} · {trade.d1Case}</span>
    </span>
  );

  return (
    <SidePanel open docked width="wide" dockedWidth={width} onDockedWidthChange={setWidth} title={title} onClose={onClose}>
      <div className={styles.body}>
        {loading ? <Loading /> : failed
          ? <EmptyState>Could not load the H1 candles of this trade. Close the panel and open it again to retry.</EmptyState>
          : candles.length === 0
            ? <EmptyState>There are no stored H1 candles of this pair around the trade.</EmptyState>
            : <SwingTradeChart trade={trade} candles={candles} history={history} fast={h1Fast} slow={h1Slow} />}
        <dl className={styles.facts}>
          <Fact label="Entry" detail={stampText(trade.entryAt)}>{price(trade.entryPrice)}</Fact>
          <Fact label="Stop" detail={`${riskPips.toFixed(1)} pips`}>{price(trade.stop)}</Fact>
          <Fact label="TP" detail={target === null ? undefined : targetLabel(trade.tp)}>{target === null ? targetLabel(trade.tp) : price(target)}</Fact>
          {trade.exitAt && trade.exitPrice !== null && (
            <Fact label={`Exit · ${trade.exitReason?.toUpperCase() ?? ''}`} detail={stampText(trade.exitAt)}>{price(trade.exitPrice)}</Fact>
          )}
          <Fact label={trade.exitAt ? 'R' : 'R now'}><span className={signClass(trade.r)}>{rText(trade.r)}</span></Fact>
          <Fact label="MFE">{mfeText(trade.mfeR)}</Fact>
          <Fact label="MAE" detail="before the MFE">{maeText(trade.maeR)}</Fact>
        </dl>
        <p className={styles.note}>
          {trade.exitAt
            ? 'The exit is the second arrow on the chart, in the colour of its reason: stop red, TP green, EMA gold.'
            : `Still open: it ends at its stop, at its TP or on an H1 close beyond EMA ${h1Slow} once the daily candles allow it.`}
        </p>
      </div>
    </SidePanel>
  );
}
