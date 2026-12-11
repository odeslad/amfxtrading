import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'accounts.pinned';

export const parsePinnedAccounts = (raw: string | null): string[] => {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((b): b is string => typeof b === 'string') : [];
  } catch {
    return [];
  }
};

export const toggledPins = (pins: string[], broker: string): string[] =>
  pins.includes(broker) ? pins.filter(b => b !== broker) : [...pins, broker];

const readStored = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

let pins: string[] = parsePinnedAccounts(readStored());
const listeners = new Set<() => void>();

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const usePinnedAccounts = (): string[] => useSyncExternalStore(subscribe, () => pins);

export const toggleAccountPin = (broker: string): void => {
  pins = toggledPins(pins, broker);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pins));
  } catch {
    // storage unavailable: pins still work in memory
  }
  for (const l of listeners) l();
};
