import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'positions.pinned';
export const PRUNE_GRACE_MS = 5000;

const read = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === 'string') : [];
  } catch {
    return [];
  }
};

let pins: string[] = read();
const listeners = new Set<() => void>();

const write = (next: string[]): void => {
  pins = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: pins still work in memory
  }
  for (const l of listeners) l();
};

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const usePinnedKeys = (): string[] => useSyncExternalStore(subscribe, () => pins);

export const togglePin = (key: string): void =>
  write(pins.includes(key) ? pins.filter(k => k !== key) : [...pins, key]);

export const brokerOfKey = (key: string): string => key.slice(0, key.lastIndexOf(':'));

// Spec 090: a pin goes once its broker has reported and the ticket stays missing
// for the grace period (a broker can send an empty list for a moment).
export function stalePins(
  keys: string[],
  openKeys: Set<string>,
  reportedBrokers: Set<string>,
  missingSince: Map<string, number>,
  now: number,
): string[] {
  const stale: string[] = [];
  for (const key of keys) {
    if (openKeys.has(key) || !reportedBrokers.has(brokerOfKey(key))) {
      missingSince.delete(key);
      continue;
    }
    const since = missingSince.get(key) ?? now;
    missingSince.set(key, since);
    if (now - since >= PRUNE_GRACE_MS) stale.push(key);
  }
  for (const key of missingSince.keys()) if (!keys.includes(key)) missingSince.delete(key);
  return stale;
}

export const unpinAll = (keys: string[]): void => {
  if (keys.length > 0) write(pins.filter(k => !keys.includes(k)));
};
