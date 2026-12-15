import { useMemo, useState } from 'react';
import { BadgeCheck, ThumbsUp, Info, ChevronDown } from 'lucide-react';
import { STORES } from '../data/stores';
import { compact, cx } from '../lib/format';
import { Stars, StoreBadge } from './ui';
import type { Product, StoreId } from '../types';

type ReviewSort = 'helpful' | 'recent' | 'high' | 'low';

const SORTS: Record<ReviewSort, string> = {
  helpful: 'Most helpful',
  recent: 'Most recent',
  high: 'Highest rating',
  low: 'Lowest rating',
};

/** Reviews block for the product page: overall score, star histogram, per-store ratings, filterable review cards. */
export default function Reviews({ product: p }: { product: Product }) {
  const rv = p.reviews!;
  const [star, setStar] = useState(0);
  const [store, setStore] = useState<'all' | StoreId>('all');
  const [sort, setSort] = useState<ReviewSort>('helpful');
  const [helped, setHelped] = useState<Record<string, boolean>>({});

  const total = Object.values(rv.distribution).reduce((a, b) => a + b, 0);
  const items = useMemo(() => {
    const list = rv.items.filter((r) => (!star || r.rating === star) && (store === 'all' || r.store === store));
    const by: Record<ReviewSort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      helpful: (a, b) => b.helpful - a.helpful,
      recent: (a, b) => b.date.localeCompare(a.date),
      high: (a, b) => b.rating - a.rating,
      low: (a, b) => a.rating - b.rating,
    };
    return [...list].sort(by[sort]);
  }, [rv, star, store, sort]);

  return (
    <section className="mt-16" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="text-2xl font-medium text-ink">
        Reviews
      </h2>

      <div className="mt-6 grid gap-8 lg:grid-cols-[320px_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-end gap-3">
              <span className="text-5xl font-light tracking-tight text-ink">{p.rating.toFixed(1)}</span>
              <div className="pb-1.5">
                <Stars value={p.rating} size={16} />
                <p className="mt-1 text-xs text-ink-muted">
                  {p.reviewCount.toLocaleString()} ratings across {rv.byStore.length} stores
                </p>
              </div>
            </div>
            <ul className="mt-5 space-y-2">
              {([5, 4, 3, 2, 1] as const).map((s) => {
                const n = rv.distribution[s] || 0;
                const pct = total ? (n / total) * 100 : 0;
                return (
                  <li key={s}>
                    <button
                      onClick={() => setStar(star === s ? 0 : s)}
                      aria-pressed={star === s}
                      className={cx('group flex w-full items-center gap-3 text-xs', star && star !== s ? 'opacity-40' : '')}
                    >
                      <span className="w-12 shrink-0 text-left text-ink-muted group-hover:text-ink">{s} star</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                        <span className="block h-full rounded-full bg-star" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-10 shrink-0 text-right tabular-nums text-ink-subtle">{Math.round(pct)}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">Rating by store</h3>
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {rv.byStore.map((s) => (
                <li key={s.store} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <StoreBadge id={s.store} />
                  <span className="flex-1 text-ink">{STORES[s.store].name}</span>
                  <Stars value={s.rating} size={12} />
                  <b className="w-7 text-right tabular-nums text-ink">{s.rating.toFixed(1)}</b>
                  <span className="w-12 text-right text-xs tabular-nums text-ink-subtle">{compact(s.count)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', ...rv.byStore.map((s) => s.store)] as Array<'all' | StoreId>).map((s) => (
              <button
                key={s}
                onClick={() => setStore(s)}
                aria-pressed={store === s}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                  store === s
                    ? 'border-[#8CA4C4]/45 bg-gradient-to-b from-[#8CA4C4] to-[#5B7394] text-white'
                    : 'border-border bg-surface text-ink-muted hover:border-ink/30 hover:text-ink',
                )}
              >
                {s !== 'all' && <StoreBadge id={s} size="xs" />}
                {s === 'all' ? 'All stores' : STORES[s].name}
              </button>
            ))}
            {star > 0 && (
              <button onClick={() => setStar(0)} className="rounded-full border border-border bg-surface-2 px-3 py-1.5 text-xs text-ink">
                {star} star only ×
              </button>
            )}
            <label className="relative ml-auto">
              <span className="sr-only">Sort reviews</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as ReviewSort)}
                className="h-8 appearance-none rounded-full border border-border bg-surface pl-3.5 pr-8 text-xs text-ink focus:border-ink/40 focus:outline-none"
              >
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle" />
            </label>
          </div>

          {rv.isSample && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-xs text-ink-muted">
              <Info size={14} className="mt-0.5 shrink-0" />
              Sample reviews for this demo, written from the product's review summary. Live reviews will load from the stores once connected.
            </p>
          )}

          <ul className="mt-4 space-y-3">
            {items.map((r) => (
              <li key={r.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} size={13} />
                  <h4 className="text-sm font-semibold text-ink">{r.title}</h4>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{r.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-subtle">
                  <span className="flex items-center gap-1.5">
                    <StoreBadge id={r.store} size="xs" />
                    {STORES[r.store].name}
                  </span>
                  {r.verified && (
                    <span className="flex items-center gap-1 text-ink-muted">
                      <BadgeCheck size={13} />
                      Verified purchase
                    </span>
                  )}
                  <span>{new Date(r.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <button
                    onClick={() => setHelped((h) => ({ ...h, [r.id]: !h[r.id] }))}
                    aria-pressed={!!helped[r.id]}
                    className={cx(
                      'ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 transition',
                      helped[r.id] ? 'bg-ink text-bg' : 'hover:bg-surface-2 hover:text-ink',
                    )}
                  >
                    <ThumbsUp size={12} />
                    Helpful · {r.helpful + (helped[r.id] ? 1 : 0)}
                  </button>
                </div>
              </li>
            ))}
            {!items.length && (
              <li className="rounded-lg bg-surface-2 p-6 text-center text-sm text-ink-muted">No reviews match these filters.</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
