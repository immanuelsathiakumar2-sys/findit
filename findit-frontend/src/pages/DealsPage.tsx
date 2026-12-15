import { useMemo, useState } from 'react';
import { RefreshCw, Tag } from 'lucide-react';
import ProductCard, { SkeletonCard } from '../components/ProductCard';
import { Page, Empty } from './PageShell';
import { CATEGORIES } from '../data/products';
import { cx, timeAgo } from '../lib/format';
import type { CardActionProps, CategoryId, DealsState, Product } from '../types';

type DealSort = 'pct' | 'save' | 'drop';

interface DealsPageProps {
  deals: DealsState;
  now: number;
  cardProps: (p: Product) => CardActionProps;
}

export default function DealsPage({ deals: feed, now, cardProps }: DealsPageProps) {
  const [cat, setCat] = useState<'all' | Exclude<CategoryId, 'electronics'>>('all');
  const [sort, setSort] = useState<DealSort>('pct');
  const all = feed.items;
  const deals = useMemo(() => {
    const list = all.filter((p) => cat === 'all' || p.category === cat);
    const by: Record<DealSort, (a: Product, b: Product) => number> = {
      pct: (a, b) => b.discountPct - a.discountPct,
      save: (a, b) => b.mrp - b.bestPrice - (a.mrp - a.bestPrice),
      drop: (a, b) =>
        Number(b.tags.includes('price-drop')) - Number(a.tags.includes('price-drop')) || b.discountPct - a.discountPct,
    };
    return [...list].sort(by[sort]);
  }, [all, cat, sort]);

  const tabs: Array<{ id: 'all' | Exclude<CategoryId, 'electronics'>; label: string }> = [
    { id: 'all', label: 'All deals' },
    ...CATEGORIES.filter((c): c is { id: Exclude<CategoryId, 'electronics'>; label: string; query: string } => c.id !== 'electronics'),
  ];

  return (
    <Page
      crumb="Deals"
      title="Today's deals"
      intro={`Every electronics deal below MRP across the stores we compare${feed.updatedAt ? `, updated ${timeAgo(feed.updatedAt, now)}` : ''}.${feed.source === 'demo' ? ' Demo prices.' : ''}`}
      actions={
        <button onClick={feed.refresh} disabled={feed.status !== 'done'} className="btn-outline">
          <RefreshCw size={15} className={cx(feed.status === 'refreshing' && 'animate-spin')} />
          Refresh
        </button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label="Deal category">
          {tabs.map((t) => {
            const n = t.id === 'all' ? all.length : all.filter((p) => p.category === t.id).length;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={cat === t.id}
                onClick={() => setCat(t.id)}
                className={cx(
                  'shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition sm:text-sm',
                  cat === t.id
                    ? 'border-[#8CA4C4]/45 bg-gradient-to-b from-[#8CA4C4] to-[#5B7394] text-white'
                    : 'border-border bg-surface text-ink-muted hover:border-ink/30 hover:text-ink',
                )}
              >
                {t.label} <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-xs text-ink-muted sm:text-sm">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as DealSort)} className="input w-auto rounded-full py-2">
            <option value="pct">Biggest % off</option>
            <option value="save">Biggest saving (₹)</option>
            <option value="drop">Recent price drops</option>
          </select>
        </label>
      </div>
      <div className="mt-6">
        {feed.status === 'loading' ? (
          <div className="grid grid-cols-1 items-stretch gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <SkeletonCard key={i} view="grid" />
            ))}
          </div>
        ) : deals.length ? (
          <div className="grid grid-cols-1 items-stretch gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {deals.map((p) => (
              <ProductCard key={p.id} p={p} view="grid" {...cardProps(p)} />
            ))}
          </div>
        ) : (
          <Empty
            icon={Tag}
            title="No deals here right now"
            body="Nothing in this category is selling below MRP at the moment. Check back soon."
          />
        )}
      </div>
    </Page>
  );
}
