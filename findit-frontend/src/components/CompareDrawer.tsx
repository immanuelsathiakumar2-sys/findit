import { useState, type CSSProperties, type ReactNode } from 'react';
import { X, ChevronUp, Scale, ArrowUpRight, Trophy } from 'lucide-react';
import { STORES } from '../data/stores';
import { money, compact, cx } from '../lib/format';
import { ProductImage, Stars, StoreBadge } from './ui';
import type { Product } from '../types';

interface CompareDrawerProps {
  products: Product[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

export default function CompareDrawer({ products, onRemove, onClear }: CompareDrawerProps) {
  const [open, setOpen] = useState(false);
  if (products.length === 0) return null;

  if (products.length === 1) {
    return (
      <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
        <div className="flex animate-slide-up items-center gap-3 rounded-pill border border-border bg-surface py-2 pl-2 pr-4 text-sm text-ink shadow-pop">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2">
            <Scale size={16} />
          </span>
          Select at least 1 more product to compare
          <button onClick={onClear} className="text-ink-subtle hover:text-ink" aria-label="Clear comparison">
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  const specKeys = [...new Set(products.flatMap((p) => Object.keys(p.specs)))];
  const minPrice = Math.min(...products.map((p) => p.bestPrice));
  const maxRating = Math.max(...products.map((p) => p.rating));
  const maxSent = Math.max(...products.map((p) => p.sentiment?.positive || 0));
  const hasRatings = products.some((p) => p.rating > 0);
  const hasSent = products.some((p) => p.sentiment);
  const cols: CSSProperties = { gridTemplateColumns: `140px repeat(${products.length}, minmax(170px, 280px))` };
  const win = 'bg-success/5 font-semibold text-success';

  return (
    <>
      {open && <div className="fixed inset-0 z-30 animate-fade-in bg-black/65 backdrop-blur-sm" onClick={() => setOpen(false)} />}
      <div className="fixed inset-x-0 bottom-0 z-40 animate-slide-up border-t border-brand/50 bg-surface/95 shadow-[0_-16px_40px_-12px_rgb(0_0_0/0.55)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 lg:px-6">
          <span className="hidden items-center gap-2 text-sm font-semibold text-ink sm:flex">
            <Scale size={18} className="text-brand" />
            Compare <span className="text-brand">{products.length}/4</span>
          </span>
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto no-scrollbar">
            {products.map((p) => (
              <div key={p.id} className="flex shrink-0 items-center gap-2 rounded-md border border-border bg-surface-2 py-1 pl-1 pr-2">
                <div className="h-9 w-12 overflow-hidden rounded-sm bg-surface">
                  <ProductImage product={p} className="h-full w-full" />
                </div>
                <div className="w-28 min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{p.title}</p>
                  <p className="text-xs font-semibold text-brand">{money(p.bestPrice)}</p>
                </div>
                <button onClick={() => onRemove(p.id)} className="text-ink-subtle hover:text-danger" aria-label={`Remove ${p.title}`}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <button onClick={onClear} className="btn-ghost hidden text-xs sm:inline-flex">
            Clear
          </button>
          <button onClick={() => setOpen(!open)} className="btn-primary shrink-0" aria-expanded={open}>
            {open ? 'Hide' : 'Compare now'}
            <ChevronUp size={16} className={cx('transition', open && 'rotate-180')} />
          </button>
        </div>

        {open && (
          <div className="max-h-[65vh] overflow-auto border-t border-border">
            <div className="mx-auto max-w-[1400px] px-4 pb-6 lg:px-6">
              <div className="min-w-max text-sm">
                <div className="sticky top-0 z-10 grid gap-3 bg-surface py-3" style={cols}>
                  <div />
                  {products.map((p) => (
                    <div key={p.id} className="flex flex-col gap-2">
                      <div className="relative h-24 rounded-md bg-surface-2">
                        <ProductImage product={p} pad="p-3" className="absolute inset-0 h-full w-full rounded-md" />
                        <button
                          onClick={() => onRemove(p.id)}
                          className="absolute right-1.5 top-1.5 rounded-full bg-surface p-1 text-ink-subtle shadow-card hover:text-danger"
                          aria-label="Remove"
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <p className="line-clamp-2 text-xs font-semibold leading-snug text-ink">{p.title}</p>
                    </div>
                  ))}
                </div>
                <Row label="Lowest price" cols={cols}>
                  {products.map((p) => (
                    <div key={p.id} className={cx('rounded-sm px-2 py-1.5', p.bestPrice === minPrice && win)}>
                      <span className="flex items-center gap-1.5 text-base font-bold text-ink">
                        {money(p.bestPrice)}
                        {p.bestPrice === minPrice && <Trophy size={13} className="text-success" />}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-normal text-ink-subtle">
                        <StoreBadge id={p.bestStore} size="xs" />
                        {STORES[p.bestStore].name}
                      </span>
                    </div>
                  ))}
                </Row>
                <Row label="Other stores" cols={cols}>
                  {products.map((p) => (
                    <div key={p.id} className="space-y-0.5 px-2 text-xs text-ink-muted">
                      {p.offers.slice(1).map((o) => (
                        <div key={o.store} className="flex justify-between gap-2">
                          <span>{STORES[o.store].name}</span>
                          <span className="tabular-nums">{money(o.price)}</span>
                        </div>
                      ))}
                      {p.offers.length === 1 && '—'}
                    </div>
                  ))}
                </Row>
                {hasRatings && (
                  <Row label="Rating" cols={cols}>
                    {products.map((p) => (
                      <div key={p.id} className={cx('flex items-center gap-1.5 rounded-sm px-2 py-1.5', p.rating === maxRating && win)}>
                        {p.rating > 0 ? (
                          <>
                            <Stars value={p.rating} size={12} />
                            <span>{p.rating.toFixed(1)}</span>
                            <span className="text-[11px] font-normal text-ink-subtle">({compact(p.reviewCount)})</span>
                          </>
                        ) : (
                          <span className="text-ink-subtle">—</span>
                        )}
                      </div>
                    ))}
                  </Row>
                )}
                {hasSent && (
                  <Row label="AI sentiment" cols={cols}>
                    {products.map((p) => (
                      <div
                        key={p.id}
                        className={cx('rounded-sm px-2 py-1.5 text-xs', p.sentiment && p.sentiment.positive === maxSent && win)}
                      >
                        {p.sentiment ? (
                          <>
                            <b>{p.sentiment.positive}% positive</b>
                            <p className="font-normal text-ink-muted">{p.sentiment.verdict}</p>
                          </>
                        ) : (
                          <span className="text-ink-subtle">—</span>
                        )}
                      </div>
                    ))}
                  </Row>
                )}
                {specKeys.map((k) => (
                  <Row key={k} label={k} cols={cols}>
                    {products.map((p) => (
                      <div key={p.id} className="px-2 py-1.5 text-ink">
                        {p.specs[k] || <span className="text-ink-subtle">—</span>}
                      </div>
                    ))}
                  </Row>
                ))}
                <div className="grid gap-3 pt-3" style={cols}>
                  <div />
                  {products.map((p) => (
                    <a
                      key={p.id}
                      href={p.offers[0].url}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="btn-primary py-2 text-xs"
                    >
                      View on {STORES[p.bestStore].name}
                      <ArrowUpRight size={14} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Row({ label, cols, children }: { label: string; cols: CSSProperties; children: ReactNode }) {
  return (
    <div className="grid items-center gap-3 border-t border-border py-1.5" style={cols}>
      <div className="text-xs font-medium text-ink-subtle">{label}</div>
      {children}
    </div>
  );
}
