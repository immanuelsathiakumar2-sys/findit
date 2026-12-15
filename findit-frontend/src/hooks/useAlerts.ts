import { useEffect, useState } from 'react';
import type { PriceAlert, Product } from '../types';
import { ALERTS_EVT, ALERTS_KEY, pushAlerts, readList, writeList } from '../lib/account';

const read = (): PriceAlert[] => readList<PriceAlert>(ALERTS_KEY);

/** Saves in this browser and, when signed in to a FindIt account, on the server too. */
const write = (list: PriceAlert[]): void => {
  writeList(ALERTS_KEY, list, ALERTS_EVT);
  pushAlerts(list);
};

export function useAlerts() {
  const [alerts, setAlerts] = useState<PriceAlert[]>(read);
  useEffect(() => {
    const sync = () => setAlerts(read());
    window.addEventListener(ALERTS_EVT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ALERTS_EVT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return {
    alerts,
    get: (id: string) => alerts.find((a) => a.id === id),
    save: (product: Product, target: number | string, anyStore: boolean) =>
      write([
        {
          id: product.id,
          title: product.title,
          target: Number(target),
          anyStore,
          store: product.bestStore,
          priceWhenSet: product.bestPrice,
          createdAt: Date.now(),
        },
        ...read().filter((a) => a.id !== product.id),
      ]),
    remove: (id: string) => write(read().filter((a) => a.id !== id)),
    clear: () => write([]),
  };
}

/** Current price an alert watches: lowest overall, or only at the store it was set for. */
export function watchedPrice(alert: PriceAlert, product?: Product | null): number | null {
  if (!product) return null;
  if (alert.anyStore) return product.bestPrice;
  return product.offers.find((o) => o.store === alert.store)?.price ?? null;
}

export const isReached = (alert: PriceAlert, product?: Product | null): boolean => {
  const p = watchedPrice(alert, product);
  return p != null && p <= alert.target;
};
