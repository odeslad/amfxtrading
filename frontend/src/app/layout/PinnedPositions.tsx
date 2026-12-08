import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { getLivePositions, getReportedBrokers, posKey, useLivePositionsByKeys } from '../../features/journal/useLivePositions';
import { fmtPnl, isBuySide, isPending, netPnl } from '../../features/journal/utils/position';
import { stalePins, unpinAll, usePinnedKeys } from '../../lib/pinnedPositions';
import styles from './PinnedPositions.module.css';

const PRUNE_EVERY_MS = 1000;

export function PinnedPositions() {
  const keys = usePinnedKeys();
  const rows = useLivePositionsByKeys(keys) ?? [];
  const missingSince = useRef(new Map<string, number>());

  useEffect(() => {
    if (keys.length === 0) return;
    const prune = () => {
      const openKeys = new Set(getLivePositions().filter(p => !isPending(p.type)).map(p => posKey(p.broker!, p.ticket)));
      unpinAll(stalePins(keys, openKeys, getReportedBrokers(), missingSince.current, Date.now()));
    };
    prune();
    const id = window.setInterval(prune, PRUNE_EVERY_MS);
    return () => window.clearInterval(id);
  }, [keys]);

  const visible = rows.filter(p => !isPending(p.type));
  if (visible.length === 0) return null;

  return (
    <div className={styles.root}>
      <div className={styles.title}>Pinned</div>
      {visible.map(p => {
        const pnl = netPnl(p);
        const to = `/chart?${new URLSearchParams({ broker: p.broker ?? '', symbol: p.symbol }).toString()}`;
        return (
          <NavLink key={posKey(p.broker!, p.ticket)} to={to} className={styles.row}>
            <span className={styles.line}>
              <span className={isBuySide(p.type) ? styles.buy : styles.sell}>{p.symbol}</span>
              <span className={pnl >= 0 ? styles.buy : styles.sell}>{fmtPnl(pnl, p.currency)}</span>
            </span>
            <span className={styles.broker}>{p.broker}</span>
          </NavLink>
        );
      })}
    </div>
  );
}
