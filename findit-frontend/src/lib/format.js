// Change currency/locale here to localise every price in the app.
export const CURRENCY = { code: 'INR', locale: 'en-IN' };

const fmt = new Intl.NumberFormat(CURRENCY.locale, {
  style: 'currency',
  currency: CURRENCY.code,
  maximumFractionDigits: 0,
});
export const money = (n) => fmt.format(n);
export const compact = (n) =>
  new Intl.NumberFormat(CURRENCY.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export function timeAgo(date, now = Date.now()) {
  const s = Math.max(0, Math.round((now - date) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
}

export const cx = (...a) => a.filter(Boolean).join(' ');
