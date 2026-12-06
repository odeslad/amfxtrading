import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { subscribe, subscribeResync } from '../../lib/ws';
import { PAGE_SIZE, withLiveEvent, type EngineEvent } from './engineEvents';

export interface UseEngineEvents {
  events: EngineEvent[];
  loading: boolean;
  hasOlder: boolean;
  loadOlder: () => void;
}

const pathOf = (account: string, before?: number): string => {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
  if (account) params.set('broker', account);
  if (before) params.set('before', String(before));
  return `/engine/events?${params.toString()}`;
};

// Spec 079: the engine's actions, newest first, kept live over WS.
export function useEngineEvents(account: string): UseEngineEvents {
  const [events, setEvents] = useState<EngineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasOlder, setHasOlder] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [prevAccount, setPrevAccount] = useState(account);
  if (account !== prevAccount) {
    setPrevAccount(account);
    setLoading(true);
  }

  useEffect(() => {
    const ac = new AbortController();
    apiFetch<EngineEvent[]>(pathOf(account), { signal: ac.signal })
      .then(page => { setEvents(page); setHasOlder(page.length === PAGE_SIZE); })
      .catch(() => {})
      .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    return () => ac.abort();
  }, [account, reloadKey]);

  useEffect(() => {
    const stopMessages = subscribe(data => {
      const message = data as { type?: string; event?: EngineEvent };
      if (message.type === 'engine_event' && message.event) {
        const live = message.event;
        setEvents(current => withLiveEvent(current, live, account));
      }
    });
    const stopResync = subscribeResync(() => setReloadKey(key => key + 1));
    return () => { stopMessages(); stopResync(); };
  }, [account]);

  const loadOlder = useCallback(() => {
    const last = events[events.length - 1];
    if (!last) return;
    apiFetch<EngineEvent[]>(pathOf(account, last.id))
      .then(page => { setEvents(current => [...current, ...page]); setHasOlder(page.length === PAGE_SIZE); })
      .catch(() => {});
  }, [account, events]);

  return { events, loading, hasOlder, loadOlder };
}
