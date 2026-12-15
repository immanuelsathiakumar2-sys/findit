import { ArrowUpRight, ChartLine, Sparkles, BadgeCheck, TrendingDown, Trophy, Heart, type LucideIcon } from 'lucide-react';
import { STORES } from '../data/stores';
import { money, compact, cx } from '../lib/format';
import { ProductImage, Stars, StoreBadge } from './ui';
import type { CardActionProps, Offer, Product, Sentiment, ViewMode } from '../types';

const TAG_META: Record<string, { label: string; Icon: LucideIcon }> = {
  'best-value': { label: 'Best Value', Icon: Trophy },
  'price-drop': { label: 'Price Drop', Icon: TrendingDown },
};

export function Verdict({ s, className }: { s?: Sentiment; className?: string }) {
  if (!s) return null;
  const dot = s.positive >= 90 ? 'text-success' : s.positive >= 80 ? 'text-accent' : 'text-warning';
  return (
    <span
      className={cx(
        'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface-2/80 px-2.5 py-1 text-[11px] leading-tight text-ink-muted',
        className,
      )}
      title="AI summary of reviews across all stores"
    >
      <Sparkles size={11} className="shrink-0 text-accent" />
      <span className="truncate">
        <b className={cx('font-semibold', dot)}>{s.positive}%</b> · {s.verdict}
      </span>
    </span>
  );
}

interface WishButtonProps {
  active: boolean;
  onClick: () => void;
  className?: string;
}

export function WishButton({ active, onClick, className }: WishButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? 'Remove from saved' : 'Save product'}
      title={active ? 'Saved' : 'Save'}
      className={cx(
        'flex h-8 w-8 items-center justify-center rounded-full border transition',
        active
          ? 'border-danger/40 bg-danger/10 text-danger'
          : 'border-border bg-surface-2/80 text-ink-subtle hover:border-ink/30 hover:text-ink',
        className,
      )}
    >
      <Heart size={15} strokeWidth={1.8} fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

function CompareToggle({ checked, onChange, disabled }: { checked: boolean; onChange: () => void; disabled: boolean }) {
  return (
    <label
      className={cx(
        'inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
        checked
          ? 'border-brand/50 bg-brand/15 text-ink'
          : 'border-border bg-surface-2/60 text-ink-muted hover:border-ink/30 hover:text-ink',
        disabled && !checked && 'cursor-not-allowed opacity-50',
      )}
      title={disabled && !checked ? 'You can compare up to 4 products' : 'Add to comparison'}
    >
      <input
        type="checkbox"
        className="h-3 w-3 accent-[rgb(var(--color-brand))]"
        checked={checked}
        disabled={disabled && !checked}
        onChange={onChange}
      />
      Compare
    </label>
  );
}

function OtherOffers({ offers }: { offers: Offer[] }) {
  const others = offers.slice(1, 3);
  if (!others.length) {
    return (
      <div className="flex min-h-[52px] items-center justify-center rounded-xl border border-border/70 bg-surface-2/50 px-3 py-2 text-[11px] text-ink-subtle">
        Only at this store right now
      </div>
    );
  }
  return (
    <ul className="min-h-[52px] space-y-1.5 rounded-xl border border-border/70 bg-surface-2/50 px-3 py-2">
      {others.map((o) => (
        <li key={o.store}>
          <a href={o.url} target="_blank" rel="noopener noreferrer sponsored" className="group flex items-center gap-2 text-xs text-ink-muted hover:text-ink">
            <StoreBadge id={o.store} size="xs" />
            <span className="flex-1 truncate text-left">{STORES[o.store].name}</span>
            <span className="font-medium tabular-nums text-ink">{money(o.price)}</span>
            <span className="text-[10px] tabular-nums text-ink-subtle">+{money(o.price - offers[0].price).replace(/\s/g, '')}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

interface ProductCardProps extends CardActionProps {
  p: Product;
  view: ViewMode;
}

export default function ProductCard({
  p,
  view,
  compared,
  compareFull,
  onCompare,
  onHistory,
  onOpen,
  saved,
  onSave,
}: ProductCardProps) {
  const best = p.offers[0];
  const store = STORES[best.store];
  const list = view === 'list';
  const tags = p.tags.filter((t) => TAG_META[t]);

  return (
    <article
      className={cx(
        'group relative flex h-full overflow-hidden rounded-2xl border bg-surface p-4 transition-all duration-200',
        compared ? 'border-brand ring-1 ring-brand/60' : 'border-border hover:border-ink/25 hover:shadow-pop',
        list ? 'flex-col gap-4 sm:flex-row sm:items-stretch' : 'flex-col',
      )}
    >
      {/* Top / Left Image Column */}
      <div className={cx('relative flex shrink-0 flex-col', list ? 'sm:w-64' : '')}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <CompareToggle checked={compared} disabled={compareFull} onChange={() => onCompare(p.id)} />
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onHistory(p)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-2/80 text-ink-subtle transition hover:border-ink/30 hover:text-ink"
              aria-label="Price history and alerts"
              title="Price history & alerts"
            >
              <ChartLine size={14} />
            </button>
            <WishButton active={saved} onClick={() => onSave(p.id)} />
          </div>
        </div>

        <button
          onClick={() => onOpen(p)}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl border border-border/60 bg-surface-2"
          aria-label={`Open ${p.title}`}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-accent/15 opacity-0 blur-2xl transition duration-500 group-hover:opacity-100"
          />
          <ProductImage
            product={p}
            pad="px-5 py-2"
            className="absolute inset-0 h-full w-full transition-transform duration-500 ease-out group-hover:scale-105"
          />
          {p.images?.[0]?.note && (
            <span
              className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] text-white/85 backdrop-blur"
              title={p.images[0].note}
            >
              Representative
            </span>
          )}
          {tags.length > 0 && (
            <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap gap-1">
              {tags.map((t) => {
                const { label, Icon } = TAG_META[t];
                return (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur"
                  >
                    <Icon size={10} className="text-[#F5B041]" />
                    {label}
                  </span>
                );
              })}
            </div>
          )}
        </button>
      </div>

      {/* Content + Pricing */}
      <div className={cx('flex min-w-0 flex-1 flex-col', list ? 'sm:flex-row sm:gap-6' : 'pt-3.5')}>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2 text-left">
          <button
            onClick={() => onOpen(p)}
            className={cx('line-clamp-2 w-full text-left text-[15px] font-medium leading-snug text-ink hover:underline', !list && 'min-h-[2.6rem]')}
          >
            {p.title}
          </button>
          <p className="line-clamp-1 w-full text-xs text-ink-muted" title={p.specSummary}>
            {p.specSummary}
          </p>

          <div className="flex min-h-[20px] items-center gap-1.5 text-xs">
            {p.rating > 0 ? (
              <>
                <Stars value={p.rating} size={13} />
                <span className="font-semibold text-ink">{p.rating.toFixed(1)}</span>
                <span className="text-ink-subtle">({compact(p.reviewCount)})</span>
                {p.tags.includes('verified') && <BadgeCheck size={14} className="text-brand" aria-label="Verified reviews" />}
              </>
            ) : (
              p.live && (
                <span className="text-ink-subtle">
                  {p.offers.length > 1 ? `Live prices from ${p.offers.length} stores` : `Live price from ${store.name}`}
                </span>
              )
            )}
          </div>

          <Verdict s={p.sentiment} />

          {list && p.sentiment && (
            <ul className="mt-1 hidden gap-x-4 gap-y-1 text-xs text-ink-muted sm:grid sm:grid-cols-2">
              {p.sentiment.pros.slice(0, 2).map((x) => (
                <li key={x} className="flex gap-1.5">
                  <span className="text-success">+</span>
                  {x}
                </li>
              ))}
              {p.sentiment.cons.slice(0, 2).map((x) => (
                <li key={x} className="flex gap-1.5">
                  <span className="text-danger">−</span>
                  {x}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={cx('mt-auto flex w-full flex-col gap-2.5', list ? 'pt-3 sm:mt-0 sm:w-64 sm:shrink-0 sm:pt-0' : 'border-t border-border/70 pt-3.5')}>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-light tracking-tight tabular-nums text-ink">{money(p.bestPrice)}</span>
                {p.mrp > p.bestPrice && <span className="text-xs tabular-nums text-ink-subtle line-through">{money(p.mrp)}</span>}
              </div>
              {p.discountPct > 0 && (
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                  {p.discountPct}% off
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
              <StoreBadge id={best.store} size="xs" />
              <span>Lowest on {store.name}</span>
            </div>
          </div>

          <OtherOffers offers={p.offers} />

          <a href={best.url} target="_blank" rel="noopener noreferrer sponsored" className="btn-primary w-full py-2.5 text-xs">
            Buy on {store.name}
            <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </article>
  );
}

export function SkeletonCard({ view }: { view: ViewMode }) {
  const list = view === 'list';
  return (
    <div
      className={cx('flex overflow-hidden rounded-2xl border border-border bg-surface p-4', list ? 'flex-col gap-4 sm:flex-row' : 'flex-col')}
      aria-hidden
    >
      <div className={cx('skeleton', list ? 'aspect-[4/3] sm:aspect-auto sm:h-52 sm:w-64' : 'aspect-[4/3]')} />
      <div className={cx('flex flex-1 flex-col gap-3', list ? 'sm:py-1' : 'pt-4')}>
        <div className="skeleton h-4 w-11/12" />
        <div className="skeleton h-3 w-2/3" />
        <div className="skeleton h-3 w-1/2" />
        <div className="mt-auto skeleton h-7 w-1/3" />
        <div className="skeleton h-14 w-full" />
        <div className="skeleton h-10 w-full rounded-full" />
      </div>
    </div>
  );
}
