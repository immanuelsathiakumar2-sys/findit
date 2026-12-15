import { useEffect, useMemo, useRef } from 'react';
import { ArrowRight, ArrowUpRight, BadgePercent, BellRing, ChevronLeft, ChevronRight, LineChart, RefreshCw, Search, Store } from 'lucide-react';
import Hero, { buildDeals } from './Hero';
import Welcome from './Welcome';
import ProductCard, { SkeletonCard } from './ProductCard';
import { StoreBadge } from './ui';
import { STORES } from '../data/stores';
import { money, timeAgo, cx } from '../lib/format';
import { href } from '../lib/route';

/**
 * Landing page (#/): deals carousel, categories, then every electronics deal from the server,
 * grouped by category, each row biggest discount first.
 */
export default function Home({ deals, now, cardProps, onOpen, onHistory, onSearch }) {
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  const loading = deals.status === 'loading';
  const heroDeals = useMemo(() => (deals.items.length ? buildDeals(deals.items) : []), [deals.items]);
  const topDeals = deals.items.slice(0, 4);
  const storeNames = deals.stores.map((s) => STORES[s]?.name).filter(Boolean);

  return (
    <main className="flex-1 pb-20">
      <Welcome onSearch={onSearch} sections={deals.sections} stores={deals.stores} />

      <div className="mx-auto w-full max-w-[1240px] px-4 lg:px-6">
        {/* where the deals come from and how fresh they are */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-5 text-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-ink-muted">
            <span className={cx('inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium', deals.source === 'live' ? 'bg-success/10 text-success' : 'bg-surface-2 text-ink-muted')}>
              <span className={cx('h-1.5 w-1.5 rounded-full', deals.source === 'live' ? 'animate-pulse bg-success' : 'bg-ink-subtle')} />
              {deals.source === 'live' ? 'Live prices' : 'Demo prices'}
            </span>
            {loading ? <span>Checking stores for deals…</span> : (
              <span>
                <b className="font-medium text-ink">{deals.items.length} electronics deals</b>
                {storeNames.length > 0 && <> from {storeNames.join(', ')}</>}
                {deals.updatedAt && <> · updated {timeAgo(deals.updatedAt, now)}</>}
              </span>
            )}
            <span className="hidden items-center gap-1 sm:flex">{deals.stores.map((s) => STORES[s] && <StoreBadge key={s} id={s} size="xs" />)}</span>
          </div>
          <button onClick={deals.refresh} disabled={loading || deals.status === 'refreshing'} className="btn-ghost -mr-3">
            <RefreshCw size={15} className={cx(deals.status === 'refreshing' && 'animate-spin')} />Refresh
          </button>
          {deals.notice && <p className="w-full text-xs text-ink-subtle">{deals.notice}</p>}
        </div>

        {/* biggest discounts across every category */}
        {(loading || topDeals.length > 0) && (
          <section className="py-12 sm:py-16" aria-labelledby="top-h">
            <SectionHead id="top-h" title="Biggest discounts today" sub="Highest % below MRP across all electronics"
              action={<a href={href('deals')} className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline">All deals<ArrowRight size={15} /></a>} />
            <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {loading ? Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} view="grid" />)
                : topDeals.map((p) => <ProductCard key={p.id} p={p} view="grid" {...cardProps(p)} />)}
            </div>
          </section>
        )}
      </div>

      {/* top deals carousel */}
      {loading ? <HeroSkeleton /> : heroDeals.length > 0 && <Hero deals={heroDeals} onOpen={onOpen} onHistory={onHistory} />}

      {/* every deal, one row per category */}
      <div className="py-12 sm:py-16">
        <div className="mx-auto w-full max-w-[1240px] space-y-14 px-4 lg:px-6">
          {loading ? <DealRow loading title="Loading deals" /> : deals.sections.map((s) => (
            <DealRow key={s.id} title={`${s.label} deals`} items={s.items} cardProps={cardProps}
              sub={s.items.length ? `${s.items.length} below MRP · from ${money(Math.min(...s.items.map((p) => p.bestPrice)))}` : null}
              onAll={() => onSearch(s.query)} />
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1240px] px-4 lg:px-6">
        <div className="border-t border-border"><HowItWorks onSearch={onSearch} stores={deals.stores} /></div>
      </div>
    </main>
  );
}

function SectionHead({ id, title, sub, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="text-2xl font-medium tracking-tight text-ink sm:text-[28px]">{title}</h2>
        {sub && <p className="mt-1 text-sm text-ink-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Horizontal, swipeable row with every deal in a category. */
function DealRow({ title, sub, items = [], cardProps, onAll, loading }) {
  const track = useRef(null);
  const scroll = (dir) => { const el = track.current; if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' }); };
  return (
    <section aria-label={title}>
      <SectionHead title={title} sub={sub} action={!loading && (
        <div className="flex items-center gap-2">
          {onAll && <button onClick={onAll} className="mr-2 inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline">See all<ArrowRight size={15} /></button>}
          {items.length > 1 && <>
            <button onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className="hidden h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:border-ink sm:flex"><ChevronLeft size={18} /></button>
            <button onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className="hidden h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:border-ink sm:flex"><ChevronRight size={18} /></button>
          </>}
        </div>
      )} />
      {!loading && !items.length ? (
        <p className="mt-6 rounded-lg bg-surface px-5 py-8 text-center text-sm text-ink-muted">Nothing here is selling below MRP right now. Check back soon.</p>
      ) : (
        <div ref={track} className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 no-scrollbar lg:-mx-0 lg:scroll-px-0 lg:px-0">
          {loading ? Array.from({ length: 4 }, (_, i) => <div key={i} className="w-[260px] shrink-0 sm:w-[280px]"><SkeletonCard view="grid" /></div>)
            : items.map((p) => (
              <div key={p.id} className="w-[260px] shrink-0 snap-start sm:w-[280px]">
                <ProductCard p={p} view="grid" {...cardProps(p)} />
              </div>
            ))}
        </div>
      )}
    </section>
  );
}

function HowItWorks({ onSearch, stores }) {
  const steps = [
    { Icon: Search, title: 'Search once', body: 'Type what you want. We ask every store we compare at the same time.' },
    { Icon: Store, title: 'Compare every store', body: 'Prices, delivery and stock side by side, so the cheapest offer is on top.' },
    { Icon: LineChart, title: 'See the price history', body: "Check whether today's price is really a deal before you buy." },
    { Icon: BellRing, title: 'Get alerted', body: 'Set a target price and we tell you when it drops.' },
  ];
  return (
    <section className="py-14 sm:py-20" aria-labelledby="how-h">
      <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <BadgePercent size={34} strokeWidth={1.4} className="text-ink" />
          <h2 id="how-h" className="mt-5 text-3xl font-light leading-tight tracking-tight text-ink sm:text-[40px]">
            One search. <b className="font-semibold">Every store.</b>
          </h2>
          <p className="mt-3 max-w-sm text-sm text-ink-muted">FindIt compares electronics prices across stores so you always buy at the right price from the right shop.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => onSearch('electronics')} className="btn-primary">Start comparing</button>
            <a href={href('how-it-works')} className="btn-secondary">How it works<ArrowUpRight size={16} /></a>
          </div>
          {stores.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
              Comparing {stores.map((s) => STORES[s] && <StoreBadge key={s} id={s} size="sm" />)}
            </div>
          )}
        </div>
        <ol className="grid gap-4 sm:grid-cols-2">
          {steps.map(({ Icon, title, body }, i) => (
            <li key={title} className="rounded-lg bg-surface-2 p-6">
              <div className="flex items-center justify-between">
                <Icon size={26} strokeWidth={1.4} className="text-ink" />
                <span className="text-xs tabular-nums text-ink-subtle">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-base font-medium text-ink">{title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function HeroSkeleton() {
  return (
    <div className="bg-navy">
      <div className="mx-auto grid max-w-[1240px] items-center gap-6 px-4 py-14 sm:grid-cols-[1.15fr_1fr] lg:px-6">
        <div className="space-y-4">
          <div className="h-5 w-40 animate-pulse rounded bg-white/10" />
          <div className="h-14 w-4/5 animate-pulse rounded bg-white/10" />
          <div className="h-4 w-3/5 animate-pulse rounded bg-white/10" />
        </div>
        <div className="h-52 animate-pulse rounded-xl bg-white/5 sm:h-72 lg:h-80" />
      </div>
    </div>
  );
}
