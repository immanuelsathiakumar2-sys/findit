import { useCallback, useEffect, useRef, useState } from 'react';
import { PRODUCTS, CATEGORIES } from '../data/products';
import { STORE_LIST } from '../data/stores';
import { LIVE, fetchDeals, rememberProducts } from '../lib/api';

const REFRESH_MS = 10 * 60 * 1000; // re-check the server every 10 min while the page is open (the server caches for 1 h)
const MIN_DISCOUNT = 5;
export const DEAL_SECTIONS = CATEGORIES.filter((c) => c.id !== 'electronics');

const byDeal = (a, b) => b.discountPct - a.discountPct || (b.mrp - b.bestPrice) - (a.mrp - a.bestPrice);

/** Same shape as the server's /api/deals, built from the demo catalog. */
function demoDeals(notice) {
  return {
    source: 'demo',
    notice,
    stores: STORE_LIST.map((s) => s.id),
    failed: [],
    updatedAt: Date.now(),
    sections: DEAL_SECTIONS.map((c) => ({
      id: c.id, label: c.label, query: c.query,
      items: PRODUCTS.filter((p) => p.category === c.id && p.discountPct >= MIN_DISCOUNT).sort(byDeal),
    })),
  };
}

/**
 * Electronics deals for the home page and #/deals. With live data on (VITE_LIVE_DATA=1) they come
 * from the FindIt server's /api/deals (official store APIs) and refresh every 10 minutes; otherwise,
 * or when the server can't be reached, from the demo catalog.
 */
export function useDeals() {
  const [state, setState] = useState({ status: 'loading', sections: [], items: [], updatedAt: null, source: LIVE ? 'live' : 'demo', notice: null, stores: [], failed: [] });
  const [nonce, setNonce] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    const ctrl = new AbortController();
    const finish = (d) => {
      const items = d.sections.flatMap((s) => s.items).sort(byDeal);
      setState({ status: 'done', ...d, items });
    };
    setState((s) => ({ ...s, status: first.current ? 'loading' : 'refreshing' }));
    first.current = false;
    if (!LIVE) {
      const t = setTimeout(() => finish(demoDeals(null)), 350); // feel like a fetch
      return () => clearTimeout(t);
    }
    fetchDeals(ctrl.signal).then((d) => {
      const items = d.sections.flatMap((s) => s.items);
      rememberProducts(items); // so #p-<id> links and saved items open after a reload
      finish({ ...d, source: 'live', notice: null });
    }).catch((err) => {
      if (err.name === 'AbortError') return;
      finish(demoDeals(err.code === 'no-stores'
        ? 'Live prices are off: the server has no store API keys yet. Showing demo deals.'
        : "Couldn't reach live prices right now. Showing demo deals."));
    });
    return () => ctrl.abort();
  }, [nonce]);

  // auto-refresh while the tab is visible
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setNonce((n) => n + 1); }, REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, refresh };
}
