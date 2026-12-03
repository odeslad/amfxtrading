import { useSyncExternalStore } from 'react';
import { pricePrecision } from '../features/journal/utils/position';

// Spec 071: notices of fired alerts, shown on desktop until the user closes them.
export interface AlertNotice {
  id: string;
  title: string;
  text: string;
  broker: string;
  symbol: string;
  timeframe?: string;
}

type Listener = () => void;

let notices: AlertNotice[] = [];
const listeners = new Set<Listener>();

const notify = (): void => listeners.forEach(listener => listener());

export function addAlertNotice(notice: Omit<AlertNotice, 'id'>): void {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  notices = [{ ...notice, id }, ...notices];
  notify();
}

export function closeAlertNotice(id: string): void {
  notices = notices.filter(n => n.id !== id);
  notify();
}

const subscribeNotices = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export function useAlertNotices(): AlertNotice[] {
  return useSyncExternalStore(subscribeNotices, () => notices);
}

interface PriceAlertMessage { broker: string; symbol: string; price: number; direction: string }
interface CrossAlertMessage { broker: string; symbol: string; timeframe: string; direction: string }

export function priceAlertNotice(m: PriceAlertMessage): Omit<AlertNotice, 'id'> {
  return { title: 'Price alert', text: `${m.broker} · ${m.symbol} crossed ${m.direction} ${m.price.toFixed(pricePrecision(m.symbol))}`, broker: m.broker, symbol: m.symbol };
}

export function crossAlertNotice(m: CrossAlertMessage): Omit<AlertNotice, 'id'> {
  return {
    title: 'Cross alert',
    text: `${m.broker} · ${m.symbol} · ${m.timeframe} · ${m.direction}`,
    broker: m.broker, symbol: m.symbol, timeframe: m.timeframe,
  };
}

export function alertNoticeLink(n: AlertNotice): string {
  const params = new URLSearchParams({ broker: n.broker, symbol: n.symbol });
  if (n.timeframe) params.set('timeframe', n.timeframe);
  return `/chart?${params.toString()}`;
}
