import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgePercent,
  BellRing,
  LineChart,
  RefreshCw,
  Search,
  Store,
} from 'lucide-react';
import Hero, { buildDeals } from '../components/Hero';
import Welcome from '../components/Welcome';
import ProductCard, { SkeletonCard } from '../components/ProductCard';
import { StoreBadge } from '../components/ui';
import { STORES } from '../data/stores';
import { money, timeAgo, cx } from '../lib/format';
import { routePath } from '../lib/route';
import type { CardActionProps, DealsState, Product, StoreId } from '../types';

interface HomePageProps {
  deals: DealsState;
  now: number;
  cardProps: (p: Product) => CardActionProps;
  onOpen: (p: Product) => void;
  onHistory: (p: Product) => void;
  onSearch: (query: string) => void;
}

/**
 * Landing page (/): welcome hero, live/demo status bar, biggest discounts grid,
 * bento deals carousel, per-category deal rows, and how-it-works bento panel.
 */
export default function HomePage({ deals, now, cardProps, onOpen, onHistory, onSearch }: HomePageProps) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  const loading = deals.status === 'loading';
  const heroDeals = useMemo(() => (deals.items.length ? buildDeals(deals.items) : []), [deals.items]);
  const topDeals = deals.items.slice(0, 4);
  const storeNames = deals.stores.map((s) => STORES[s]?.name).filter(Boolean);

  return (
    <main className="flex-1 pb-20">
      <Welcome onSearch={onSearch} sections={deals.sections} stores={deals.stores} />

      <div className="mx-auto w-full max-w-[1240px] px-4 pt-6 lg:px-6">
        {/* Status bento bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm sm:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-ink-muted">
            <span
              className={cx(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
                deals.source === 'live'
                  ? 'border-success/25 bg-success/10 text-success'
                  : 'border-border bg-surface-2 text-ink-muted',
              )}
            >
              <span className={cx('h-1.5 w-1.5 rounded-full', deals.source === 'live' ? 'animate-pulse bg-success' : 'bg-ink-subtle')} />
              {deals.source === 'live' ? 'Live prices' : 'Demo prices'}
            </span>
            {loading ? (
              <span>Checking stores for deals…</span>
            ) : (
              <span>
                <b className="font-medium text-ink">{deals.items.length} electronics deals</b>
                {storeNames.length > 0 && <> from {storeNames.join(', ')}</>}
                {deals.updatedAt && <> · updated {timeAgo(deals.updatedAt, now)}</>}
              </span>
            )}
            <span className="hidden items-center gap-1 sm:flex">
              {deals.stores.map((s) => STORES[s] && <StoreBadge key={s} id={s} size="xs" />)}
            </span>
          </div>
          <button onClick={deals.refresh} disabled={loading || deals.status === 'refreshing'} className="btn-outline px-3.5 py-1.5 text-xs">
            <RefreshCw size={13} className={cx(deals.status === 'refreshing' && 'animate-spin')} />
            Refresh
          </button>
          {deals.notice && <p className="w-full text-xs text-ink-subtle">{deals.notice}</p>}
        </div>

        {/* Biggest discounts across every category */}
        {(loading || topDeals.length > 0) && (
          <section className="py-10 sm:py-14" aria-labelledby="top-h">
            <SectionHead
              id="top-h"
              title="Biggest discounts today"
              sub="Highest % below MRP across all electronics"
              action={
                <Link to={routePath('deals')} className="btn-outline px-4 py-2 text-xs">
                  All deals
                  <ArrowRight size={14} />
                </Link>
              }
            />
            <div className="mt-6 grid grid-cols-1 items-stretch gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {loading
                ? Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} view="grid" />)
                : topDeals.map((p) => <ProductCard key={p.id} p={p} view="grid" {...cardProps(p)} />)}
            </div>
          </section>
        )}
      </div>

      {/* Top deals bento carousel */}
      {loading ? <HeroSkeleton /> : heroDeals.length > 0 && <Hero deals={heroDeals} onOpen={onOpen} onHistory={onHistory} />}

      {/* Every deal, one row per category */}
      <div className="py-12 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] space-y-14 px-4 lg:px-6">
          {loading ? (
            <DealRow loading title="Loading deals" />
          ) : (
            deals.sections.map((s) => (
              <DealRow
                key={s.id}
                title={`${s.label} deals`}
                items={s.items}
                cardProps={cardProps}
                sub={
                  s.items.length
                    ? `${s.items.length} below MRP · from ${money(Math.min(...s.items.map((p) => p.bestPrice)))}`
                    : null
                }
                onAll={() => onSearch(s.query)}
              />
            ))
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1240px] px-4 lg:px-6">
        <HowItWorks onSearch={onSearch} stores={deals.stores} />
      </div>
    </main>
  );
}

function SectionHead({ id, title, sub, action }: { id?: string; title: string; sub?: string | null; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="text-2xl font-light tracking-tight text-ink sm:text-[30px]">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-ink-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

interface DealRowProps {
  title: string;
  sub?: string | null;
  items?: Product[];
  cardProps?: (p: Product) => CardActionProps;
  onAll?: () => void;
  loading?: boolean;
}

function DealRow({ title, sub, items = [], cardProps, onAll, loading }: DealRowProps) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' });
  };
  return (
    <section aria-label={title}>
      <SectionHead
        title={title}
        sub={sub}
        action={
          !loading && (
            <div className="flex items-center gap-2">
              {onAll && (
                <button onClick={onAll} className="btn-outline mr-1 px-3.5 py-1.5 text-xs">
                  See all
                  <ArrowRight size={14} />
                </button>
              )}
              {items.length > 1 && (
                <>
                  <button
                    onClick={() => scroll(-1)}
                    aria-label={`Scroll ${title} left`}
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink-muted transition hover:border-ink/35 hover:text-ink sm:flex"
                  >
                    <ArrowLeft size={15} />
                  </button>
                  <button
                    onClick={() => scroll(1)}
                    aria-label={`Scroll ${title} right`}
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink-muted transition hover:border-ink/35 hover:text-ink sm:flex"
                  >
                    <ArrowRight size={15} />
                  </button>
                </>
              )}
            </div>
          )
        }
      />
      {!loading && !items.length ? (
        <p className="mt-6 rounded-2xl border border-border bg-surface px-5 py-8 text-center text-sm text-ink-muted">
          Nothing here is selling below MRP right now. Check back soon.
        </p>
      ) : (
        <div
          ref={track}
          className="-mx-4 mt-6 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 no-scrollbar lg:-mx-0 lg:scroll-px-0 lg:px-0"
        >
          {loading
            ? Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="w-[270px] shrink-0 sm:w-[290px]">
                  <SkeletonCard view="grid" />
                </div>
              ))
            : items.map((p) => (
                <div key={p.id} className="w-[270px] shrink-0 snap-start sm:w-[290px]">
                  <ProductCard p={p} view="grid" {...cardProps!(p)} />
                </div>
              ))}
        </div>
      )}
    </section>
  );
}

function HowItWorks({ onSearch, stores }: { onSearch: (q: string) => void; stores: StoreId[] }) {
  const steps = [
    { Icon: Search, title: 'Search once', tag: 'Real-time', dot: 'bg-[#8CA4C4]', body: 'Type what you want. We query every configured store simultaneously.' },
    { Icon: Store, title: 'Compare every store', tag: 'Best offer', dot: 'bg-[#F5B041]', body: 'Prices, delivery and stock aligned side by side, cheapest on top.' },
    { Icon: LineChart, title: 'See the price history', tag: '90-day track', dot: 'bg-success', body: "Verify whether today's discount is genuinely a low price." },
    { Icon: BellRing, title: 'Get alerted', tag: 'Price drop', dot: 'bg-[#F5B041]', body: 'Set a target price and get flagged as soon as any store hits it.' },
  ];
  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-10" aria-labelledby="how-h">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.85fr] lg:items-center lg:gap-12">
        <div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-surface-2 text-ink">
            <BadgePercent size={22} strokeWidth={1.6} />
          </span>
          <h2 id="how-h" className="mt-5 text-3xl font-light leading-tight tracking-tight text-ink sm:text-[38px]">
            One search. <b className="font-semibold">Every store.</b>
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
            FindIt compares electronics prices and review verdicts across stores so you always buy at the right price from the right shop.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => onSearch('electronics')} className="btn-primary">
              Start comparing
            </button>
            <Link to={routePath('how-it-works')} className="btn-secondary">
              How it works
              <ArrowUpRight size={15} />
            </Link>
          </div>
          {stores.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
              <span>Comparing</span>
              {stores.map((s) => STORES[s] && <StoreBadge key={s} id={s} size="sm" />)}
            </div>
          )}
        </div>
        <ol className="grid gap-3.5 sm:grid-cols-2">
          {steps.map(({ Icon, title, tag, dot, body }, i) => (
            <li key={title} className="flex flex-col justify-between rounded-2xl border border-border bg-surface-2/80 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-ink">
                  <Icon size={18} strokeWidth={1.6} />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                  <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />
                  {tag}
                </span>
              </div>
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">{title}</h3>
                  <span className="text-[11px] tabular-nums text-ink-subtle">0{i + 1}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function HeroSkeleton() {
  return (
    <div className="border-y border-border bg-navy dark:border-white/[0.06]">
      <div className="mx-auto max-w-[1240px] px-4 py-10 lg:px-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-ink/10 dark:bg-white/10" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="h-56 animate-pulse rounded-2xl bg-ink/[0.06] dark:bg-white/[0.05]" />
          <div className="h-56 animate-pulse rounded-2xl bg-ink/[0.06] dark:bg-white/[0.05]" />
          <div className="h-56 animate-pulse rounded-2xl bg-ink/[0.06] dark:bg-white/[0.05]" />
        </div>
      </div>
    </div>
  );
}
