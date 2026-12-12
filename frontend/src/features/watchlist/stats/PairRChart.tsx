import type { PairTotal } from './statsMath';
import { rLabel } from './statsRange';
import styles from './StatsCharts.module.css';

interface PairRChartProps {
  pairs: PairTotal[];
  showBroker: boolean;
  title?: string;
}

const MIN_SCALE_R = 1;

export function PairRChart({ pairs, showBroker, title = 'Day R per pair · sum over the range, best to worst' }: PairRChartProps) {
  const scale = Math.max(MIN_SCALE_R, ...pairs.map(p => Math.abs(p.r)));
  const width = (r: number): string => `${(Math.abs(r) / scale) * 100}%`;

  return (
    <div className={styles.chart}>
      <div className={styles.head}>
        <span className={styles.title}>{title}</span>
      </div>
      <div className={styles.pairs}>
        {pairs.map(p => (
          <div key={`${p.broker}|${p.symbol}`} className={styles.pairRow}>
            <span className={styles.pairName}>{p.symbol}{showBroker && <span className={styles.pairBroker}> {p.broker.toUpperCase()}</span>}</span>
            <div className={styles.negSide}>{p.r < 0 && <div className={styles.barDown} style={{ width: width(p.r) }} />}</div>
            <div className={styles.posSide}>{p.r > 0 && <div className={styles.barUp} style={{ width: width(p.r) }} />}</div>
            <span className={p.r > 0 ? styles.up : p.r < 0 ? styles.down : styles.value}>{rLabel(p.r)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
