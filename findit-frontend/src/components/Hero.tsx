import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChartLine,
  Check,
  Pause,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import { STORES } from '../data/stores';
import { money, cx } from '../lib/format';
import { ProductImage, StoreBadge } from './ui';
import type { HeroDeal, Product } from '../types';

const INTERVAL = 5000;

export function buildDeals(results: Product[]): HeroDeal[] {
  if (results.length < 2) return [];
  const used = new Set<string>();
  const take = (label: string, sorted: Product[], note: (p: Product) => string): HeroDeal | null => {
    const p = sorted.find((x) => !used.has(x.id));
    if (!p) return null;
    used.add(p.id);
    return { label, product: p, note: note(p) };
  };
  const by = (fn: (a: Product, b: Product) => number) => [...results].sort(fn);
  const rated = results.some((p) => p.sentiment && p.rating > 0);
  if (!rated) {
    const pct = (p: Product) => (p.mrp > p.bestPrice ? 1 - p.bestPrice / p.mrp : 0);
    return [
      take('Biggest discount.', by((a, b) => pct(b) - pct(a)), (p) =>
        p.discountPct > 0 ? `${p.discountPct}% below MRP right now` : 'Live store price',
      ),
      take('Biggest price cut.', by((a, b) => b.mrp - b.bestPrice - (a.mrp - a.bestPrice)), (p) =>
        `${money(p.mrp - p.bestPrice)} below MRP right now`,
      ),
      take('Lowest price.', by((a, b) => a.bestPrice - b.bestPrice), () => 'Cheapest in these results'),
      take(
        'Compared across stores.',
        by((a, b) => b.offers.length - a.offers.length || pct(b) - pct(a)),
        (p) => `Checked on ${p.offers.length} store${p.offers.length > 1 ? 's' : ''}`,
      ),
    ].filter((d): d is HeroDeal => d !== null);
  }
  return [
    take(
      'AI pick. Best value.',
      by((a, b) => (b.sentiment?.positive || 0) / b.bestPrice - (a.sentiment?.positive || 0) / a.bestPrice),
      (p) => p.sentiment?.verdict || '',
    ),
    take('Biggest price drop.', by((a, b) => b.mrp - b.bestPrice - (a.mrp - a.bestPrice)), (p) =>
      `${money(p.mrp - p.bestPrice)} below MRP right now`,
    ),
    take('Top rated.', by((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount), (p) =>
      `${p.rating.toFixed(1)} stars from ${p.reviewCount.toLocaleString()} reviews`,
    ),
    take('Lowest price.', by((a, b) => a.bestPrice - b.bestPrice), (p) => p.sentiment?.verdict || ''),
    take('Most reviewed.', by((a, b) => b.reviewCount - a.reviewCount), (p) =>
      `${p.sentiment?.positive || 0}% of ${p.reviewCount.toLocaleString()} reviewers are positive`,
    ),
  ].filter((d): d is HeroDeal => d !== null);
}

interface BarSample {
  id: string;
  heightPct: number;
  highlight: boolean;
  price: number;
}

function buildTrendBars(p: Product): { bars: BarSample[]; avgPct: number; lowPrice: number } {
  const hist = p.priceHistory;
  const points =
    hist && hist.length >= 6
      ? Array.from({ length: 10 }, (_, idx) => hist[Math.floor((idx * (hist.length - 1)) / 9)].price)
      : p.offers.map((o) => o.price);

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || min * 0.1 || 1;
  const avg = points.reduce((a, b) => a + b, 0) / points.length;

  const bars: BarSample[] = points.map((price, idx) => {
    const norm = (price - min) / span;
    const heightPct = Math.round(32 + norm * 56);
    const isBest = price <= min + span * 0.25 || idx === points.length - 1;
    return { id: `${p.id}-b${idx}`, heightPct, highlight: isBest, price };
  });

  const avgPct = Math.round(32 + ((avg - min) / span) * 56);
  return { bars, avgPct, lowPrice: min };
}

interface SlideProps {
  deal: HeroDeal;
  index: number;
  total: number;
  onOpen: (p: Product) => void;
  onHistory: (p: Product) => void;
  onPrev: () => void;
  onNext: () => void;
  active: boolean;
}

function Slide({ deal, index, total, onOpen, onHistory, onPrev, onNext, active }: SlideProps) {
  const { product: p, label, note } = deal;
  const name = p.title
    .split(/\s+\(|\s+-\s+|,|\|/)[0]
    .split(' ')
    .slice(0, 6)
    .join(' ')
    .replace(/^(Apple|Samsung|Google|Sony|Lenovo|ASUS|Acer|HP|Dell|MSI|Microsoft|JBL|boAt|Redmi)\s+/, '');
  const words = name.split(' ');
  const bold = words.pop();
  const tab = active ? 0 : -1;
  const savings = Math.max(0, p.mrp - p.bestPrice);
  const bestStore = STORES[p.bestStore];
  const { bars, avgPct, lowPrice } = useMemo(() => buildTrendBars(p), [p]);

  return (
    <div className="w-full shrink-0 snap-start" role="group" aria-roledescription="slide" aria-label={label} aria-hidden={!active}>
      <div className="mx-auto max-w-[1240px] px-4 pb-6 pt-8 sm:pt-10 lg:px-6">
        {/* Top row: headline + frosted status badge + action pills */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle dark:text-white/45">{label}</p>
              <h2 className="mt-1.5 text-3xl font-light leading-tight tracking-tight text-ink dark:text-white sm:text-4xl lg:text-[42px]">
                {words.join(' ')} <b className="font-semibold text-ink dark:text-white">{bold}</b>
              </h2>
            </div>

            <div className="flex items-center gap-3.5 border-border sm:border-l sm:pl-8 dark:border-white/10">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface shadow-card dark:border-white/15 dark:bg-white/[0.06] dark:shadow-inner">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-bg dark:bg-white dark:text-[#0B0C10]">
                  <Check size={12} strokeWidth={3} />
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink dark:text-white">
                  {p.discountPct > 0 ? `${p.discountPct}% off on ${bestStore.name}` : `Live on ${bestStore.name}`}
                </p>
                <p className="truncate text-xs text-ink-muted dark:text-white/50">{note}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              tabIndex={tab}
              onClick={() => onOpen(p)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium text-ink shadow-card transition hover:border-ink/30 hover:bg-surface-2 dark:border-white/15 dark:bg-white/[0.05] dark:text-white dark:hover:border-white/35 dark:hover:bg-white/10"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-bg dark:bg-white dark:text-[#0B0C10]">
                <Plus size={12} strokeWidth={2.5} />
              </span>
              Details
            </button>
            <a tabIndex={tab} href={p.offers[0].url} target="_blank" rel="noopener noreferrer sponsored" className="btn-primary h-10 px-5">
              View Deal
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>

        {/* Sub-bar: slide indicator + store count + arrow buttons */}
        <div className="mt-7 flex items-center justify-between gap-4 border-t border-border pt-5 dark:border-white/[0.08]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-surface leading-none shadow-card dark:border-white/10 dark:bg-white/[0.04]">
              <span className="text-xs font-semibold tabular-nums text-ink dark:text-white">0{index + 1}</span>
              <span className="mt-0.5 text-[10px] text-ink-subtle dark:text-white/40">of 0{total}</span>
            </div>
            <p className="text-sm text-ink-muted dark:text-white/55">
              Comparing <b className="font-medium text-ink dark:text-white">{p.offers.length} store{p.offers.length > 1 ? 's' : ''}</b>
              {savings > 0 && (
                <>
                  {' '}
                  · <span className="font-medium text-accent">Save {money(savings)}</span>
                </>
              )}
            </p>
          </div>

          {total > 1 && (
            <div className="flex items-center gap-2">
              <button
                tabIndex={tab}
                onClick={onPrev}
                aria-label="Previous deal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink-muted transition hover:border-ink/35 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white/75 dark:hover:border-white/30 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <ArrowLeft size={15} />
              </button>
              <button
                tabIndex={tab}
                onClick={onNext}
                aria-label="Next deal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink-muted transition hover:border-ink/35 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white/75 dark:hover:border-white/30 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </div>

        {/* 3-Card Bento Grid */}
        <div
          className={cx(
            'mt-5 grid gap-4 transition-all duration-700 md:grid-cols-12',
            active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
          )}
        >
          {/* Card 1: Lowest Price Spotlight */}
          <div className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card dark:border-white/10 dark:bg-[#121318] md:col-span-4">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(245,176,65,0.45)_0%,rgba(255,106,31,0.16)_45%,transparent_72%)] blur-xl dark:bg-[radial-gradient(circle,rgba(245,176,65,0.65)_0%,rgba(255,106,31,0.22)_45%,transparent_72%)]"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-ink-muted dark:text-white/75">
                <StoreBadge id={p.bestStore} size="xs" />
                <span>Lowest on {bestStore.name}</span>
              </div>
              <button
                tabIndex={tab}
                onClick={() => onHistory(p)}
                aria-label="Price history"
                title="Price history & alerts"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-bg shadow-md transition hover:scale-105 dark:bg-white dark:text-[#0B0C10]"
              >
                <ChartLine size={15} />
              </button>
            </div>

            <div className="relative z-10 mt-8">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-light tracking-tight tabular-nums text-ink dark:text-white sm:text-[38px]">
                  {money(p.bestPrice)}
                </span>
                {p.mrp > p.bestPrice && (
                  <span className="text-sm tabular-nums text-ink-subtle line-through dark:text-white/35">{money(p.mrp)}</span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-ink-muted dark:text-white/50">
                {p.offers.length > 1
                  ? `Next best: ${STORES[p.offers[1].store].name} at ${money(p.offers[1].price)}`
                  : 'Best verified store price'}
              </p>
            </div>
          </div>

          {/* Card 2: Product Visual with warm amber atmospheric glow */}
          <button
            tabIndex={tab}
            onClick={() => onOpen(p)}
            className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl border border-amber-200/80 bg-[#FFF8EE] p-5 text-left shadow-card dark:border-white/10 dark:bg-[#17120E] md:col-span-4"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_68%_45%,rgba(245,158,11,0.32)_0%,rgba(234,138,21,0.14)_42%,rgba(255,248,238,0.92)_84%)] dark:bg-[radial-gradient(circle_at_68%_45%,rgba(245,158,11,0.48)_0%,rgba(217,100,28,0.28)_38%,rgba(18,19,24,0.95)_82%)]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-20 bg-[linear-gradient(90deg,rgba(15,23,42,0.08)_1px,transparent_1px)] bg-[length:6px_100%] dark:bg-[linear-gradient(90deg,rgba(255,255,255,0.12)_1px,transparent_1px)]"
            />

            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink dark:text-white/85">
                <Sparkles size={13} className="text-accent" />
                {p.sentiment ? 'AI Verdict' : 'Featured Deal'}
              </span>
              {p.images?.[0]?.note && (
                <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] text-ink/75 backdrop-blur dark:bg-black/50 dark:text-white/75">
                  Representative
                </span>
              )}
            </div>

            <div className="relative z-10 my-2 flex h-28 items-center justify-center">
              <ProductImage
                product={p}
                fit="contain"
                className="h-full w-full drop-shadow-[0_14px_24px_rgba(15,23,42,0.2)] transition duration-500 group-hover:scale-105 dark:drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)]"
              />
            </div>

            <div className="relative z-10 flex items-end justify-between gap-2">
              <span className="text-3xl font-light tracking-tight tabular-nums text-ink dark:text-white sm:text-4xl">
                {p.sentiment ? `${p.sentiment.positive}%` : `${p.discountPct}%`}
              </span>
              <span className="max-w-[150px] truncate text-right text-xs text-ink-muted dark:text-white/70">
                {p.sentiment ? p.sentiment.verdict : 'Below MRP'}
              </span>
            </div>
          </button>

          {/* Card 3: Price Stability & Store Comparison Bar Chart */}
          <div className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card dark:border-white/10 dark:bg-[#121318] md:col-span-4">
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-10 left-1/2 h-32 w-64 -translate-x-1/2 rounded-full bg-[#6E85A3]/15 blur-2xl"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-sm text-ink dark:text-white/80">Price Stability</span>
              <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] text-ink-muted dark:border-white/10 dark:bg-white/[0.05] dark:text-white/75">
                Low: <b className="font-semibold text-ink dark:text-white">{money(lowPrice)}</b>
              </span>
            </div>

            <div className="relative z-10 mt-6 flex h-32 items-end gap-2 pt-4">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink/20 dark:border-white/25"
                style={{ bottom: `${avgPct}%` }}
              />
              <div className="pointer-events-none absolute left-2 top-3 z-20 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-bg shadow-md dark:bg-white dark:text-[#0B0C10]">
                Now: {money(p.bestPrice)}
              </div>

              {bars.map((b, idx) => (
                <div key={b.id} className="flex h-full flex-1 items-end">
                  <div
                    className={cx(
                      'w-full rounded-t-md transition-all duration-700',
                      b.highlight
                        ? 'bg-gradient-to-b from-[#F5B041] to-[#F5B041]/25 dark:to-[#694312]/40'
                        : 'bg-gradient-to-b from-[#6E85A3]/75 to-[#6E85A3]/20 dark:from-[#6E85A3]/80 dark:to-[#222834]/35',
                    )}
                    style={{
                      height: active ? `${b.heightPct}%` : '18%',
                      transitionDelay: `${idx * 35}ms`,
                    }}
                    title={money(b.price)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HeroProps {
  deals: HeroDeal[];
  onOpen: (p: Product) => void;
  onHistory: (p: Product) => void;
}

export default function Hero({ deals, onOpen, onHistory }: HeroProps) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [hidden, setHidden] = useState(false);
  const n = deals.length;
  const running = n > 1 && !paused && !hovered && !hidden;

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const next = (i + n) % n;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
      setIndex(next);
    },
    [n],
  );

  const key = deals.map((d) => d.product.id).join();
  useEffect(() => {
    setIndex(0);
    track.current?.scrollTo({ left: 0 });
  }, [key]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let t: number | undefined;
    const onScroll = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => setIndex(Math.round(el.scrollLeft / el.clientWidth)), 80);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(index + 1), INTERVAL);
    return () => window.clearTimeout(t);
  }, [running, index, go]);

  if (!n) return null;

  return (
    <section
      className="relative overflow-hidden border-y border-border bg-navy text-ink dark:border-white/[0.06] dark:text-white"
      aria-roledescription="carousel"
      aria-label="Top deals"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
      onTouchStart={() => setHovered(true)}
      onTouchEnd={() => setTimeout(() => setHovered(false), 4000)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/3 h-72 w-[520px] rounded-full bg-[radial-gradient(circle,rgba(110,133,163,0.14)_0%,rgba(245,176,65,0.06)_50%,transparent_75%)] blur-3xl"
      />

      <div ref={track} className="flex snap-x snap-mandatory overflow-x-auto no-scrollbar" aria-live={running ? 'off' : 'polite'}>
        {deals.map((d, i) => (
          <Slide
            key={d.product.id}
            deal={d}
            index={i}
            total={n}
            active={i === index}
            onOpen={onOpen}
            onHistory={onHistory}
            onPrev={() => go(index - 1)}
            onNext={() => go(index + 1)}
          />
        ))}
      </div>

      {n > 1 && (
        <div className="mx-auto flex max-w-[1240px] items-center justify-center gap-3 px-4 pb-6 sm:justify-start lg:px-6">
          <div className="flex items-center gap-1.5">
            {deals.map((d, i) => (
              <button
                key={d.product.id}
                onClick={() => go(i)}
                aria-label={`Deal ${i + 1}: ${d.label}`}
                aria-current={i === index}
                className={cx(
                  'relative h-1.5 overflow-hidden rounded-full transition-all duration-300',
                  i === index
                    ? 'w-10 bg-ink/15 dark:bg-white/20'
                    : 'w-1.5 bg-ink/20 hover:bg-ink/45 dark:bg-white/25 dark:hover:bg-white/50',
                )}
              >
                {i === index && (
                  <span
                    key={`${index}-${running}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-accent"
                    style={running ? { animation: `deal-progress ${INTERVAL}ms linear forwards` } : { width: '100%' }}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play deals' : 'Pause deals'}
            title={paused ? 'Play' : 'Pause'}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-subtle transition hover:text-ink dark:text-white/50 dark:hover:text-white"
          >
            {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
          </button>
          <span className="text-xs tabular-nums text-ink-subtle dark:text-white/40">
            {index + 1} / {n}
          </span>
        </div>
      )}
    </section>
  );
}
