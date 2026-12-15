import { Link } from 'react-router-dom';
import { BellRing, BellOff, Trash2, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Page, Empty } from './PageShell';
import { ProductImage, StoreBadge } from '../components/ui';
import { STORES } from '../data/stores';
import { useAlerts, watchedPrice, isReached } from '../hooks/useAlerts';
import { money, cx } from '../lib/format';
import { ROUTES, routePath } from '../lib/route';
import type { Product } from '../types';

interface AlertsPageProps {
  catalog: Map<string, Product>;
  onOpen: (p: Product) => void;
  onHistory: (p: Product) => void;
}

export default function AlertsPage({ catalog, onOpen, onHistory }: AlertsPageProps) {
  const { alerts, remove, clear } = useAlerts();
  const rows = alerts
    .map((a) => {
      const p = catalog.get(a.id);
      return { a, p, now: watchedPrice(a, p), reached: isReached(a, p) };
    })
    .sort((x, y) => Number(y.reached) - Number(x.reached) || y.a.createdAt - x.a.createdAt);
  const reached = rows.filter((r) => r.reached).length;

  return (
    <Page
      crumb="Price alerts"
      title="Price alerts"
      intro={
        alerts.length
          ? `${alerts.length} alert${alerts.length > 1 ? 's' : ''}${reached ? `, ${reached} at your target price` : ''}. Prices are checked every time you visit.`
          : 'Pick a target price and FindIt flags the product when any store drops to it.'
      }
      actions={
        alerts.length > 1 && (
          <button onClick={clear} className="btn-ghost text-sm">
            <Trash2 size={15} />
            Remove all
          </button>
        )
      }
    >
      {rows.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {rows.map(({ a, p, now, reached: hit }) => (
            <li key={a.id} className={cx('flex flex-col gap-4 p-4 sm:flex-row sm:items-center', hit && 'bg-success/5')}>
              <button onClick={() => p && onOpen(p)} disabled={!p} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                <span className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2">
                  {p && <ProductImage product={p} pad="p-1.5" className="h-full w-full" />}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-medium text-ink hover:underline">{a.title}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-subtle">
                    {a.anyStore ? (
                      'Any store'
                    ) : (
                      <>
                        <StoreBadge id={a.store} size="xs" />
                        {STORES[a.store]?.name} only
                      </>
                    )}{' '}
                    · set {new Date(a.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                  </span>
                </span>
              </button>
              <div className="flex items-center gap-6 sm:gap-8">
                <div className="text-right">
                  <p className="text-[11px] text-ink-subtle">Target</p>
                  <p className="text-sm font-semibold tabular-nums text-ink">{money(a.target)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-ink-subtle">Now</p>
                  <p className={cx('text-sm font-semibold tabular-nums', hit ? 'text-success' : 'text-ink')}>
                    {now != null ? money(now) : '—'}
                  </p>
                </div>
                <span className={cx('hidden w-32 items-center gap-1.5 text-xs font-medium sm:flex', hit ? 'text-success' : 'text-ink-muted')}>
                  {hit ? (
                    <>
                      <CheckCircle2 size={15} />
                      Target reached
                    </>
                  ) : p && now != null ? (
                    <>
                      <BellRing size={15} />
                      {money(now - a.target)} to go
                    </>
                  ) : (
                    'Not in current results'
                  )}
                </span>
                <div className="ml-auto flex gap-1">
                  {p && (
                    <button onClick={() => onHistory(p)} className="btn-ghost h-9 px-2.5 text-xs">
                      Edit
                    </button>
                  )}
                  {hit && p && (
                    <a
                      href={p.offers.find((o) => o.price === now)?.url || p.offers[0].url}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="btn-primary h-9 px-3 py-0 text-xs"
                    >
                      Buy
                      <ArrowUpRight size={14} />
                    </a>
                  )}
                  <button
                    onClick={() => remove(a.id)}
                    className="btn-ghost h-9 w-9 p-0"
                    aria-label={`Remove alert for ${a.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          icon={BellOff}
          title="No price alerts yet"
          body="Open any product's price history (the chart icon) and set the price you'd be happy to pay."
        >
          <Link to={ROUTES.home} className="btn-primary">
            Browse products
          </Link>
          <Link to={routePath('deals')} className="btn-outline px-4">
            See today's deals
          </Link>
        </Empty>
      )}
      <p className="mt-4 text-xs text-ink-subtle">
        Alerts are saved in this browser. They show here and on the bell icon when a price reaches your target.
      </p>
    </Page>
  );
}
