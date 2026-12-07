import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { matchesColorFilter } from './utils/colorFilter';
import { useNavigate } from 'react-router-dom';
import { type Position, fmt, fmtDistance, fmtLocalTime, TYPE_LABEL, isBuySide, isPending, orderDistancePips, sameSymbol } from './utils/position';
import { type FilterOptions } from './FiltersPanel';
import { type OrderFilterValues } from './utils/orderFilters';
import { OrderCard } from './OrderCard';
import { ColorBadge } from './ColorBadge';
import { posKey, setLiveColor, useLivePositions } from './useLivePositions';
import { isVisible, useVisibility } from '../../lib/visibility';
import { EngineMark, GroupStar } from '../../shared/ui';
import { useGroupMarks } from '../../lib/useEntryGroups';
import { isEngineMagic, matchesSource } from '../../lib/engineSource';
import styles from './JournalPage.module.css';

interface PendingOrdersProps {
  filters: OrderFilterValues;
  onOptionsChange: (options: FilterOptions) => void;
  onGroupChange: (group: Position[] | null) => void;
  onEdit: (p: Position) => void;
  onCancel: (p: Position) => void;
}

export function PendingOrders({ filters, onOptionsChange, onGroupChange, onEdit, onCancel }: PendingOrdersProps) {
  const navigate = useNavigate();
  // The live feed is subscribed here, not by the page: only this tab renders per update.
  const live = useLivePositions();
  const visibility = useVisibility();
  const orders = useMemo(
    () => live.positions.filter(p => isPending(p.type) && isVisible(visibility, p.broker ?? '', p.symbol)),
    [live.positions, visibility],
  );
  const colors = live.colors;
  const markOf = useGroupMarks(live.positions);
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);
  const onColorChange = setLiveColor;

  const options = useMemo(() => {
    const brokers = [...new Set(orders.map(p => p.broker ?? '').filter(Boolean))].sort();
    const symbols = [...new Set(orders.map(p => p.symbol).filter(Boolean))].sort();
    const activeColors = [...new Set(orders.map(p => colors.get(posKey(p.broker!, p.ticket)) ?? '').filter(Boolean))];
    return { brokers, symbols, colors: activeColors, key: `${brokers.join(',')}|${symbols.join(',')}|${activeColors.join(',')}` };
  }, [orders, colors]);
  const optionsKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (options.key === optionsKeyRef.current) return;
    optionsKeyRef.current = options.key;
    onOptionsChange({ brokers: options.brokers, symbols: options.symbols, colors: options.colors });
  }, [options, onOptionsChange]);

  const handleOpenChart = useCallback((p: Position) => {
    const params = new URLSearchParams({ broker: p.broker ?? '', symbol: p.symbol });
    navigate(`/chart?${params.toString()}`);
  }, [navigate]);

  const filtered = useMemo(() => orders.filter(p => {
    if (filters.broker && p.broker !== filters.broker) return false;
    if (filters.symbol && p.symbol !== filters.symbol) return false;
    if (filters.orderType && String(p.type) !== filters.orderType) return false;
    if (filters.side === 'buy' && !isBuySide(p.type)) return false;
    if (filters.side === 'sell' && isBuySide(p.type)) return false;
    if (!matchesSource(filters.source, p.magic)) return false;
    if (!matchesColorFilter(filters.color, colors.get(posKey(p.broker!, p.ticket)))) return false;
    return true;
  }), [orders, filters, colors]);

  // The group actions apply when every listed order shares symbol and type, as in Positions.
  const group = useMemo(() => {
    if (filtered.length < 1) return null;
    const { symbol, type } = filtered[0];
    return filtered.every(p => sameSymbol(p.symbol, symbol) && p.type === type) ? filtered : null;
  }, [filtered]);

  const groupKey = group ? group.map(p => `${p.broker}:${p.ticket}`).join(',') : '';
  const groupKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (groupKey === groupKeyRef.current) return;
    groupKeyRef.current = groupKey;
    onGroupChange(group);
  }, [groupKey, group, onGroupChange]);

  if (orders.length === 0) {
    return <div className={styles.empty}>No pending orders</div>;
  }

  if (filtered.length === 0) {
    return <div className={styles.empty}>No orders match the selected filters</div>;
  }

  return (
    <>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Broker</th>
              <th>Symbol</th>
              <th>Type</th>
              <th>Lots</th>
              <th>Price</th>
              <th>Distance</th>
              <th>SL</th>
              <th>TP</th>
              <th>Placed</th>
              <th className={styles.actionsCell} aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const distance = orderDistancePips(p);
              return (
                <tr
                  key={`${p.broker}-${p.ticket}`}
                  className={hoveredGroup !== null && markOf(p.broker, p.ticket)?.id === hoveredGroup ? styles.groupRow : undefined}
                  onDoubleClick={() => handleOpenChart(p)}
                  onMouseEnter={() => setHoveredGroup(markOf(p.broker, p.ticket)?.id ?? null)}
                  onMouseLeave={() => setHoveredGroup(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <td className={styles.broker}>
                  <span className={styles.brokerCell}>
                    {markOf(p.broker, p.ticket) && <GroupStar color={markOf(p.broker, p.ticket)!.color} />}
                    {p.broker}
                  </span>
                </td>
                  <td>
                    <span className={styles.symbolCell}>
                      <ColorBadge
                        broker={p.broker!}
                        ticket={p.ticket}
                        color={colors.get(posKey(p.broker!, p.ticket))}
                        onColorChange={onColorChange}
                      />
                      {isEngineMagic(p.magic) && <EngineMark state={p.engineManaged === false ? 'released' : 'managed'} />}
                      <span className={isBuySide(p.type) ? styles.buy : styles.sell}>{p.symbol}</span>
                    </span>
                  </td>
                  <td className={isBuySide(p.type) ? styles.buy : styles.sell}>{TYPE_LABEL[p.type]}</td>
                  <td>{fmt(p.lots, 2)}</td>
                  <td>{fmt(p.openPrice, 5)}</td>
                  <td className={distance === null ? styles.muted : distance >= 0 ? styles.profit : styles.loss}>{fmtDistance(distance)}</td>
                  <td>{p.sl ? fmt(p.sl, 5) : '—'}</td>
                  <td>{p.tp ? fmt(p.tp, 5) : '—'}</td>
                  <td>{fmtLocalTime(p.openTime, p.brokerOffset)}</td>
                  <td className={styles.actionsCell}>
                    <div className={styles.rowActions}>
                      <div className={styles.rowActionsInner}>
                        <button type="button" className={styles.editBtn} onClick={() => onEdit(p)}>Edit</button>
                        <button type="button" className={styles.closeBtn} onClick={() => onCancel(p)}>Cancel</button>
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.cards}>
        {filtered.map(p => (
          <OrderCard
            key={`${p.broker}-${p.ticket}`}
            order={p}
            color={colors.get(posKey(p.broker!, p.ticket))}
            groupColor={markOf(p.broker, p.ticket)?.color}
            onColorChange={onColorChange}
            onEdit={onEdit}
            onCancel={onCancel}
            onOpenChart={handleOpenChart}
          />
        ))}
      </div>
    </>
  );
}
