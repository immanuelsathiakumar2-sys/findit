import { useEffect, useRef, useState } from 'react';
import { searchProducts } from '../data/products';
import { STORE_LIST } from '../data/stores';
import { LIVE, streamSearch, rememberProducts } from '../lib/api';
import type { SearchState } from '../types';

const IDLE: SearchState = {
  status: 'idle',
  items: [],
  category: 'mixed',
  stores: [],
  scanned: [],
  failed: [],
  updatedAt: null,
  source: LIVE ? 'live' : 'demo',
  notice: null,
};

export function useSearch(query: string, nonce = 0): SearchState {
  const [state, setState] = useState<SearchState>(IDLE);
  const runId = useRef(0);

  useEffect(() => {
    if (!query.trim()) {
      setState(IDLE);
      return undefined;
    }
    const id = ++runId.current;
    const alive = () => runId.current === id;

    const runDemo = (notice: string | null = null) => {
      const ids = STORE_LIST.map((s) => s.id);
      setState((s) => ({ ...s, status: 'loading', stores: ids, scanned: [], failed: [], source: 'demo', notice }));
      const timers = ids.map((sid, i) =>
        setTimeout(() => {
          if (alive()) setState((s) => ({ ...s, scanned: [...s.scanned, sid] }));
        }, 220 + i * 230),
      );
      timers.push(
        setTimeout(() => {
          if (!alive()) return;
          const { items, category } = searchProducts(query);
          setState((s) => ({
            ...s,
            status: 'done',
            query,
            items,
            category,
            scanned: ids,
            updatedAt: Date.now(),
          }));
        }, 220 + ids.length * 230 + 150),
      );
      return () => timers.forEach(clearTimeout);
    };

    if (!LIVE) return runDemo();

    const ctrl = new AbortController();
    let cleanupDemo: (() => void) | null = null;
    setState((s) => ({
      ...s,
      status: 'loading',
      stores: s.stores.length ? s.stores : ['flipkart', 'amazon'],
      scanned: [],
      failed: [],
      source: 'live',
      notice: null,
    }));
    streamSearch(
      query,
      (ev) => {
        if (!alive()) return;
        if (ev.type === 'start') setState((s) => ({ ...s, stores: ev.stores }));
        else if (ev.type === 'store') {
          setState((s) => ({
            ...s,
            scanned: [...s.scanned, ev.store],
            failed: ev.ok ? s.failed : [...s.failed, ev.store],
          }));
        } else if (ev.type === 'done') {
          rememberProducts(ev.items);
          setState((s) => ({
            ...s,
            status: 'done',
            query,
            items: ev.items,
            category: ev.category,
            updatedAt: ev.updatedAt || Date.now(),
          }));
        } else if (ev.type === 'error') {
          cleanupDemo = runDemo(
            ev.code === 'no-stores'
              ? 'Live prices are off: the server has no store API keys yet. Showing demo data.'
              : ev.message,
          );
        }
      },
      ctrl.signal,
    ).catch((err: unknown) => {
      if ((err instanceof Error && err.name === 'AbortError') || !alive()) return;
      cleanupDemo = runDemo("Couldn't reach live prices right now. Showing demo data.");
    });
    return () => {
      ctrl.abort();
      cleanupDemo?.();
    };
  }, [query, nonce]);

  return state;
}

export function useNow(interval = 15000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}
