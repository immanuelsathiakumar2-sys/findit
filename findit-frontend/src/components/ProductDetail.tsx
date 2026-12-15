import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ChartLine,
  ChevronRight,
  MemoryStick,
  Cpu,
  HardDrive,
  Monitor,
  BatteryFull,
  Weight,
  Gpu,
  Tag,
  Bluetooth,
  AudioLines,
  Ear,
  Microchip,
  Truck,
  Store,
  ShieldCheck,
  Sparkles,
  BadgeCheck,
  type LucideIcon,
} from 'lucide-react';
import { STORES } from '../data/stores';
import { money, compact, cx } from '../lib/format';
import { ProductImage, Stars, StoreBadge } from './ui';
import ProductCard, { WishButton } from './ProductCard';
import Reviews from './Reviews';
import type { CardActionProps, CategoryId, Product } from '../types';

const SPEC_ICONS: Record<string, LucideIcon> = {
  Brand: Tag,
  RAM: MemoryStick,
  Processor: Cpu,
  Storage: HardDrive,
  GPU: Gpu,
  Display: Monitor,
  Weight,
  Battery: BatteryFull,
  Chipset: Microchip,
  Type: Ear,
  'Noise Cancelling': AudioLines,
  Connectivity: Bluetooth,
};

interface ProductDetailProps {
  product: Product;
  similar: Product[];
  onBack: () => void;
  onCategory: (cat: Exclude<CategoryId, 'electronics'>) => void;
  onHistory: (p: Product) => void;
  saved: boolean;
  onSave: (id: string) => void;
  cardProps: (p: Product) => CardActionProps;
}

export default function ProductDetail({
  product: p,
  similar,
  onBack,
  onCategory,
  onHistory,
  saved,
  onSave,
  cardProps,
}: ProductDetailProps) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [p.id]);
  const best = p.offers[0];
  const specs = Object.entries(p.specs).filter(([k]) => k !== 'Brand');
  const catLabel = { laptops: 'Laptops', smartphones: 'Smartphones', audio: 'Audio' }[p.category];

  return (
    <div className="mx-auto max-w-[1240px] px-4 lg:px-6">
      <nav className="flex items-center gap-2 py-6 text-xs text-ink-subtle sm:py-8" aria-label="Breadcrumb">
        <button onClick={onBack} className="hover:text-ink">
          Home
        </button>
        <ChevronRight size={13} />
        <button onClick={() => onCategory(p.category)} className="hover:text-ink">
          {catLabel}
        </button>
        <ChevronRight size={13} />
        <span className="truncate text-ink-muted">{p.brand}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Gallery p={p} saved={saved} onSave={onSave} />

        <div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[38px]">{p.title}</h1>
          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-light tabular-nums tracking-tight text-ink sm:text-4xl">{money(p.bestPrice)}</span>
            {p.mrp > p.bestPrice && <span className="text-lg tabular-nums text-ink-subtle line-through">{money(p.mrp)}</span>}
            {p.discountPct > 0 && (
              <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">{p.discountPct}% off</span>
            )}
          </div>
          <p className="mt-2.5 flex items-center gap-2 text-sm text-ink-muted">
            <StoreBadge id={best.store} size="xs" />
            {p.offers.length > 1
              ? `Lowest price on ${STORES[best.store].name}, checked across ${p.offers.length} stores`
              : `Live price from ${STORES[best.store].name}`}
          </p>

          {p.rating > 0 && (
            <div className="mt-5 flex items-center gap-2 text-sm">
              <Stars value={p.rating} size={16} />
              <b className="text-ink">{p.rating.toFixed(1)}</b>
              <a
                href="#reviews"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-ink-muted underline-offset-2 hover:text-ink hover:underline"
              >
                {p.reviewCount.toLocaleString()} reviews across stores
              </a>
              {p.tags.includes('verified') && <BadgeCheck size={16} className="text-brand" />}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {specs.map(([k, v]) => {
              const Icon = SPEC_ICONS[k] || Tag;
              return (
                <div key={k} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-muted">
                    <Icon size={18} strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-ink-subtle">{k}</p>
                    <p className="truncate text-sm font-medium text-ink" title={v}>
                      {v}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {p.sentiment && (
            <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-ink">
                <Sparkles size={15} className="text-accent" />
                AI review summary · {p.sentiment.positive}% positive
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {p.sentiment.verdict}, based on {compact(p.reviewCount)} reviews from all stores.
              </p>
              <div className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <ul className="space-y-1">
                  {p.sentiment.pros.map((x) => (
                    <li key={x} className="flex gap-2 text-ink">
                      <span className="text-success">+</span>
                      {x}
                    </li>
                  ))}
                </ul>
                <ul className="space-y-1">
                  {p.sentiment.cons.map((x) => (
                    <li key={x} className="flex gap-2 text-ink-muted">
                      <span className="text-danger">−</span>
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button onClick={() => onSave(p.id)} className="btn-secondary py-3.5">
              {saved ? 'Saved to wishlist' : 'Add to Wishlist'}
            </button>
            <a href={best.url} target="_blank" rel="noopener noreferrer sponsored" className="btn-primary py-3.5">
              Buy on {STORES[best.store].name}
              <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 text-xs">
            {(
              [
                [Truck, 'Fastest delivery', best.delivery || 'See store'],
                [Store, best.inStock === false ? 'Stock' : 'In stock', best.inStock === false ? 'Check store' : `${p.offers.length} store${p.offers.length > 1 ? 's' : ''}`],
                [ShieldCheck, p.live ? 'Price checked' : 'Price tracked', p.live ? 'Just now' : '90 days'],
              ] as Array<[LucideIcon, string, string]>
            ).map(([Icon, a, b]) => (
              <div key={a} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-2">
                  <Icon size={18} strokeWidth={1.6} className="text-ink-muted" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-ink-subtle">{a}</span>
                  <b className="block truncate font-medium text-ink">{b}</b>
                </span>
              </div>
            ))}
          </div>

          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">All store prices</h2>
              <button onClick={() => onHistory(p)} className="btn-outline px-3 py-1.5 text-xs">
                <ChartLine size={14} />
                Price history & alerts
              </button>
            </div>
            <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {p.offers.map((o, i) => (
                <li key={o.store} className="flex items-center gap-3 px-4 py-3.5">
                  <StoreBadge id={o.store} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">
                      {STORES[o.store].name}
                      {i === 0 && (
                        <span className="ml-2 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                          Lowest
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink-subtle">
                      {o.delivery ? `Delivery ${o.delivery.toLowerCase()}` : o.inStock === false ? 'Out of stock' : 'Delivery details on store'}
                    </p>
                  </div>
                  <span className="text-right">
                    <b className="block text-sm tabular-nums text-ink">{money(o.price)}</b>
                    {i > 0 && <span className="text-[11px] tabular-nums text-ink-subtle">+{money(o.price - best.price)}</span>}
                  </span>
                  <a
                    href={o.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className={cx('px-3.5 py-2 text-xs', i === 0 ? 'btn-primary' : 'btn-outline')}
                  >
                    Visit
                    <ArrowUpRight size={13} />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {p.reviews ? <Reviews product={p} /> : <StoreReviews p={p} />}

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-light tracking-tight text-ink">Related products</h2>
          <div className="mt-6 grid grid-cols-1 items-stretch gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => (
              <ProductCard key={s.id} p={s} view="grid" {...cardProps(s)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Gallery({ p, saved, onSave }: { p: Product; saved: boolean; onSave: (id: string) => void }) {
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [p.id]);
  const imgs = p.images?.length ? p.images : [null];
  const cur = p.images?.[i];
  return (
    <div className="lg:sticky lg:top-40 lg:self-start">
      <div className="flex flex-col-reverse gap-4 sm:flex-row">
        {imgs.length > 1 && (
          <div className="flex gap-3 sm:flex-col" role="tablist" aria-label="Product photos">
            {imgs.map((_, k) => (
              <button
                key={k}
                role="tab"
                aria-selected={k === i}
                onClick={() => setI(k)}
                className={cx(
                  'h-16 w-16 overflow-hidden rounded-md bg-surface-2 transition sm:h-20 sm:w-20',
                  k === i ? 'ring-2 ring-ink' : 'opacity-60 hover:opacity-100',
                )}
              >
                <ProductImage product={p} index={k} className="h-full w-full" />
              </button>
            ))}
          </div>
        )}
        <div className="relative flex-1 overflow-hidden rounded-2xl border border-border bg-surface">
          <ProductImage product={p} index={i} pad="p-8" fit="contain" className="aspect-square w-full" />
          <WishButton active={saved} onClick={() => onSave(p.id)} className="absolute right-3 top-3" />
        </div>
      </div>
      {cur?.store && <p className="mt-2 text-[11px] leading-snug text-ink-subtle">Photo from {STORES[cur.store].name}</p>}
      {cur?.credit && (
        <p className="mt-2 text-[11px] leading-snug text-ink-subtle">
          {cur.note && <span className="text-ink-muted">{cur.note}. </span>}
          Photo: {cur.credit.author},{' '}
          <a href={cur.credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
            {cur.credit.license}
          </a>
          , via{' '}
          <a href={cur.credit.source} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
            Wikimedia Commons
          </a>
        </p>
      )}
    </div>
  );
}

function StoreReviews({ p }: { p: Product }) {
  return (
    <section className="mt-16" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="text-2xl font-medium text-ink">
        Reviews
      </h2>
      <div className="mt-6 rounded-lg bg-surface-2 p-5">
        <p className="text-sm text-ink-muted">Ratings and reviews for this product are on each store's page.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {p.offers.map((o) => (
            <a
              key={o.store}
              href={o.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="btn-secondary py-2.5 text-sm"
            >
              <StoreBadge id={o.store} size="xs" />
              Read reviews on {STORES[o.store].name}
              <ArrowUpRight size={14} />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
