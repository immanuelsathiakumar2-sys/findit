// Change currency/locale here to localise every price in the app.
export const CURRENCY = { code: 'INR', locale: 'en-IN' } as const;

const fmt = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  maximumFractionDigits: 0,
});

export const money = (n: number): string => fmt.format(n);

export const compact = (n: number): string =>
  new Intl.NumberFormat(CURRENCY.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export function timeAgo(date: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - date) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
}

export const cx = (...a: Array<string | false | null | undefined>): string => a.filter(Boolean).join(' ');
