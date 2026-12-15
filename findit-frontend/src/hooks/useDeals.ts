import { useCallback, useEffect, useRef, useState } from 'react';
import { PRODUCTS, CATEGORIES } from '../data/products';
import { STORE_LIST } from '../data/stores';
import { LIVE, fetchDeals, rememberProducts } from '../lib/api';
import type { DealSection, DealsResponse, DealsState, Product } from '../types';

const REFRESH_MS = 10 * 60 * 1000;
const MIN_DISCOUNT = 5;
export const DEAL_SECTIONS = CATEGORIES.filter(
  (c): c is { id: Exclude<typeof c.id, 'electronics'>; label: string; query: string } => c.id !== 'electronics',
);

const byDeal = (a: Product, b: Product) => b.discountPct - a.discountPct || b.mrp - b.bestPrice - (a.mrp - a.bestPrice);

function demoDeals(notice: string | null): DealsResponse {
  const sections: DealSection[] = DEAL_SECTIONS.map((c) => ({
    id: c.id,
    label: c.label,
    query: c.query,
    items: PRODUCTS.filter((p) => p.category === c.id && p.discountPct >= MIN_DISCOUNT).sort(byDeal),
  }));
  return {
    source: 'demo',
    notice,
    stores: STORE_LIST.map((s) => s.id),
    failed: [],
    updatedAt: Date.now(),
    sections,
  };
}

export function useDeals(): DealsState {
  const [state, setState] = useState<Omit<DealsState, 'refresh'>>({
    status: 'loading',
    sections: [],
    items: [],
    updatedAt: null,
    source: LIVE ? 'live' : 'demo',
    notice: null,
    stores: [],
    failed: [],
  });
  const [nonce, setNonce] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    const ctrl = new AbortController();
    const finish = (d: DealsResponse) => {
      const items = d.sections.flatMap((s) => s.items).sort(byDeal);
      setState({
        status: 'done',
        source: d.source ?? 'demo',
        notice: d.notice,
        stores: d.stores,
        failed: d.failed,
        updatedAt: d.updatedAt,
        sections: d.sections,
        items,
      });
    };
    setState((s) => ({ ...s, status: first.current ? 'loading' : 'refreshing' }));
    first.current = false;
    if (!LIVE) {
      const t = setTimeout(() => finish(demoDeals(null)), 350);
      return () => clearTimeout(t);
    }
    fetchDeals(ctrl.signal)
      .then((d) => {
        const items = d.sections.flatMap((s) => s.items);
        rememberProducts(items);
        finish({ ...d, source: 'live', notice: null });
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        const code = typeof err === 'object' && err !== null && 'code' in err ? (err as { code?: string }).code : undefined;
        finish(
          demoDeals(
            code === 'no-stores'
              ? 'Live prices are off: the server has no store API keys yet. Showing demo deals.'
              : "Couldn't reach live prices right now. Showing demo deals.",
          ),
        );
      });
    return () => ctrl.abort();
  }, [nonce]);

  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) setNonce((n) => n + 1);
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, refresh };
}
