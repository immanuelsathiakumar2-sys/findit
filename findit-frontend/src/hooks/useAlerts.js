import { useEffect, useState } from 'react';

/**
 * Price alerts, kept in this browser (localStorage) until there is an account/alert service.
 * An alert is "reached" when the product's current lowest price is at or below the target.
 * All components using this hook stay in sync (same tab and other tabs).
 */
const KEY = 'findit:alerts';
const EVT = 'findit:alerts-changed';

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(EVT));
};

export function useAlerts() {
  const [alerts, setAlerts] = useState(read);
  useEffect(() => {
    const sync = () => setAlerts(read());
    window.addEventListener(EVT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener('storage', sync); };
  }, []);
  return {
    alerts,
    get: (id) => alerts.find((a) => a.id === id),
    save: (product, target, anyStore) => write([
      { id: product.id, title: product.title, target: Number(target), anyStore, store: product.bestStore, priceWhenSet: product.bestPrice, createdAt: Date.now() },
      ...read().filter((a) => a.id !== product.id),
    ]),
    remove: (id) => write(read().filter((a) => a.id !== id)),
    clear: () => write([]),
  };
}

/** Current price an alert watches: lowest overall, or only at the store it was set for. */
export function watchedPrice(alert, product) {
  if (!product) return null;
  if (alert.anyStore) return product.bestPrice;
  return product.offers.find((o) => o.store === alert.store)?.price ?? null;
}

export const isReached = (alert, product) => {
  const p = watchedPrice(alert, product);
  return p != null && p <= alert.target;
};
