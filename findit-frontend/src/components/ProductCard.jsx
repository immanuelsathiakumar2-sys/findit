import { ArrowUpRight, ChartLine, Sparkles, BadgeCheck, TrendingDown, Trophy, Heart } from 'lucide-react';
import { STORES } from '../data/stores';
import { money, compact, cx } from '../lib/format';
import { ProductImage, Stars, StoreBadge } from './ui';

const TAG_META = {
  'best-value': { label: 'Best Value', Icon: Trophy },
  'price-drop': { label: 'Price Drop', Icon: TrendingDown },
};

export function Verdict({ s, className }) {
  if (!s) return null;
  const dot = s.positive >= 90 ? 'text-success' : s.positive >= 80 ? 'text-ink' : 'text-warning';
  return (
    <span className={cx('inline-flex max-w-full items-center gap-1.5 rounded-md bg-surface px-2.5 py-1 text-[11px] leading-tight text-ink-muted', className)} title="AI summary of reviews across all stores">
      <Sparkles size={12} className="shrink-0 text-accent" />
      <span className="truncate"><b className={cx('font-semibold', dot)}>{s.positive}% Positive</b> • {s.verdict}</span>
    </span>
  );
}

export function WishButton({ active, onClick, className }) {
  return (
    <button onClick={onClick} aria-pressed={active} aria-label={active ? 'Remove from saved' : 'Save product'} title={active ? 'Saved' : 'Save'}
      className={cx('flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-110', active ? 'text-danger' : 'text-ink-subtle hover:text-ink', className)}>
      <Heart size={22} strokeWidth={1.5} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

function CompareToggle({ checked, onChange, disabled }) {
  return (
    <label className={cx('flex cursor-pointer select-none items-center gap-1.5 text-[11px] font-medium', checked ? 'text-ink' : 'text-ink-subtle hover:text-ink', disabled && !checked && 'cursor-not-allowed opacity-50')}
      title={disabled && !checked ? 'You can compare up to 4 products' : 'Add to comparison'}>
      <input type="checkbox" className="h-3.5 w-3.5 accent-[rgb(var(--color-brand))]" checked={checked} disabled={disabled && !checked} onChange={onChange} />
      Compare
    </label>
  );
}

function OtherOffers({ offers }) {
  const others = offers.slice(1, 4);
  if (!others.length) return <p className="py-1 text-center text-[11px] text-ink-subtle">Only available at this store right now</p>;
  return (
    <ul className="space-y-1 rounded-md bg-surface px-3 py-2">
      {others.map((o) => (
        <li key={o.store}>
          <a href={o.url} target="_blank" rel="noopener noreferrer sponsored" className="group flex items-center gap-2 text-xs text-ink-muted hover:text-ink">
            <StoreBadge id={o.store} size="xs" />
            <span className="flex-1 truncate text-left">{STORES[o.store].name}</span>
            <span className="font-medium tabular-nums text-ink">{money(o.price)}</span>
            <span className="w-12 text-right text-[10px] tabular-nums text-ink-subtle">+{money(o.price - offers[0].price).replace(/\s/g, '')}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function ProductCard({ p, view, compared, compareFull, onCompare, onHistory, onOpen, saved, onSave }) {
  const best = p.offers[0];
  const store = STORES[best.store];
  const list = view === 'list';
  const tags = p.tags.filter((t) => TAG_META[t]);

  return (
    <article className={cx('group relative flex overflow-hidden rounded-lg bg-surface-2 transition-all duration-200',
      compared ? 'ring-2 ring-ink' : 'hover:shadow-pop',
      list ? 'flex-col sm:flex-row' : 'flex-col')}>
      {/* image area */}
      <div className={cx('relative shrink-0', list ? 'sm:w-64' : '')}>
        <div className="flex items-center justify-between px-3 pt-3">
          <CompareToggle checked={compared} disabled={compareFull} onChange={() => onCompare(p.id)} />
          <WishButton active={saved} onClick={() => onSave(p.id)} />
        </div>
        <button onClick={() => onOpen(p)} className="relative mx-3 mt-2 block aspect-[4/3] w-[calc(100%-1.5rem)] overflow-hidden rounded-md" aria-label={`Open ${p.title}`}>
          <ProductImage product={p} pad="px-4 py-1" className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-110" />
          {p.images?.[0]?.note && <span className="absolute right-1.5 top-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[9px] text-white/85 backdrop-blur" title={p.images[0].note}>Representative photo</span>}
        </button>
        <div className="pointer-events-none absolute inset-x-5 bottom-2 flex items-end justify-between">
          <div className="flex gap-1">
            {tags.map((t) => { const { label, Icon } = TAG_META[t]; return (
              <span key={t} className="inline-flex items-center gap-1 rounded-[5px] bg-surface/95 px-1.5 py-0.5 text-[10px] font-medium text-ink shadow-[0_1px_2px_rgb(0_0_0/0.12)]"><Icon size={10} />{label}</span>
            ); })}
          </div>
          <button onClick={() => onHistory(p)} className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full bg-surface/95 text-ink-muted shadow-[0_1px_2px_rgb(0_0_0/0.12)] transition hover:bg-ink hover:text-bg" aria-label="Price history and alerts" title="Price history & alerts">
            <ChartLine size={15} />
          </button>
        </div>
      </div>

      <div className={cx('flex min-w-0 flex-1 flex-col gap-2 px-4 pb-5 pt-3', list ? 'sm:flex-row sm:gap-6 sm:py-5 sm:pl-2 sm:pr-5' : 'items-center text-center')}>
        <div className={cx('flex w-full min-w-0 flex-1 flex-col gap-2', !list && 'items-center')}>
          <button onClick={() => onOpen(p)} className={cx('line-clamp-2 w-full text-base font-medium leading-snug text-ink hover:underline', !list && 'min-h-[2.75rem]')}>{p.title}</button>
          <p className="line-clamp-1 w-full text-xs text-ink-muted" title={p.specSummary}>{p.specSummary}</p>
          {p.rating > 0 ? (
            <div className="flex items-center gap-1.5 text-xs">
              <Stars value={p.rating} size={13} />
              <span className="font-semibold text-ink">{p.rating.toFixed(1)}</span>
              <span className="text-ink-subtle">({compact(p.reviewCount)})</span>
              {p.tags.includes('verified') && <BadgeCheck size={14} className="text-ink" aria-label="Verified reviews" />}
            </div>
          ) : p.live && (
            <p className="text-xs text-ink-subtle">{p.offers.length > 1 ? `Live prices from ${p.offers.length} stores` : `Live price from ${store.name}`}</p>
          )}
          <Verdict s={p.sentiment} />
          {list && p.sentiment && (
            <ul className="mt-1 hidden gap-x-4 gap-y-1 text-xs text-ink-muted sm:grid sm:grid-cols-2">
              {p.sentiment.pros.slice(0, 2).map((x) => <li key={x} className="flex gap-1.5"><span className="text-success">+</span>{x}</li>)}
              {p.sentiment.cons.slice(0, 2).map((x) => <li key={x} className="flex gap-1.5"><span className="text-danger">−</span>{x}</li>)}
            </ul>
          )}
        </div>

        <div className={cx('flex w-full flex-col gap-3', list && 'sm:w-64 sm:shrink-0')}>
          <div className={cx('pt-1', !list && 'text-center')}>
            <div className={cx('flex items-baseline gap-2', !list && 'justify-center')}>
              <span className="text-2xl font-semibold tabular-nums tracking-tight text-ink">{money(p.bestPrice)}</span>
              {p.mrp > p.bestPrice && <span className="text-sm tabular-nums text-ink-subtle line-through">{money(p.mrp)}</span>}
            </div>
            <div className={cx('mt-1 flex items-center gap-1.5 text-xs text-ink-muted', !list && 'justify-center')}>
              <StoreBadge id={best.store} size="xs" />Lowest on {store.name}
              {p.discountPct > 0 && <span className="font-semibold text-success">· {p.discountPct}% off</span>}
            </div>
          </div>
          <OtherOffers offers={p.offers} />
          <a href={best.url} target="_blank" rel="noopener noreferrer sponsored" className="btn-primary mt-auto w-full">
            Buy on {store.name}<ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </article>
  );
}

export function SkeletonCard({ view }) {
  const list = view === 'list';
  return (
    <div className={cx('flex overflow-hidden rounded-lg bg-surface-2', list ? 'flex-col sm:flex-row' : 'flex-col')} aria-hidden>
      <div className={cx('m-3 skeleton bg-border/60', list ? 'aspect-[4/3] sm:aspect-auto sm:h-52 sm:w-60' : 'aspect-[4/3]')} />
      <div className={cx('flex flex-1 flex-col gap-2.5 px-4 pb-5', !list && 'items-center')}>
        <div className="skeleton h-4 w-11/12 bg-border/60" />
        <div className="skeleton h-4 w-2/3 bg-border/60" />
        <div className="skeleton h-3 w-1/2 bg-border/60" />
        <div className="mt-2 skeleton h-7 w-1/3 bg-border/60" />
        <div className="skeleton h-14 w-full bg-border/60" />
        <div className="mt-1 skeleton h-11 w-full bg-border/60" />
      </div>
    </div>
  );
}
