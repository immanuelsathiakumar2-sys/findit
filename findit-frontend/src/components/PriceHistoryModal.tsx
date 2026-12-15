import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { X, BellRing, TrendingDown, TrendingUp, Minus, CheckCircle2 } from 'lucide-react';
import { STORES } from '../data/stores';
import { money, cx } from '../lib/format';
import { ProductImage, StoreBadge } from './ui';
import { useAlerts } from '../hooks/useAlerts';
import { routePath } from '../lib/route';
import type { PricePoint, Product } from '../types';

const RANGES = [
  { d: 30, l: '1M' },
  { d: 60, l: '2M' },
  { d: 90, l: '3M' },
] as const;

function Chart({ data }: { data: PricePoint[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 220;
  const pad = { l: 56, r: 12, t: 12, b: 26 };
  const prices = data.map((d) => d.price);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const span = hi - lo || 1;
  const y0 = lo - span * 0.12;
  const y1 = hi + span * 0.12;
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - y0) / (y1 - y0)) * (H - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.price).toFixed(1)}`).join('');
  const area = `${line}L${x(data.length - 1)},${H - pad.b}L${x(0)},${H - pad.b}Z`;
  const ticks = [0, 1, 2, 3].map((i) => y0 + ((y1 - y0) * (i + 0.5)) / 4);
  const minI = prices.indexOf(lo);
  const fmtDate = (s: string) => new Date(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none select-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label="Price history line chart"
      >
        <defs>
          <linearGradient id="ph-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(var(--color-brand))" stopOpacity=".16" />
            <stop offset="1" stopColor="rgb(var(--color-brand))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgb(var(--color-border))" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-subtle text-[10px]">
              {money(Math.round(t / 100) * 100)}
            </text>
          </g>
        ))}
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 6}
            textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}
            className="fill-ink-subtle text-[10px]"
          >
            {fmtDate(data[i].date)}
          </text>
        ))}
        <path d={area} fill="url(#ph-fill)" />
        <path d={line} fill="none" stroke="rgb(var(--color-brand))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(minI)} cy={y(lo)} r="4" fill="rgb(var(--color-success))" stroke="rgb(var(--color-surface))" strokeWidth="2" />
        <text x={x(minI)} y={y(lo) + 16} textAnchor="middle" className="fill-success text-[10px] font-semibold">
          Low
        </text>
        <circle
          cx={x(data.length - 1)}
          cy={y(prices[prices.length - 1])}
          r="4"
          fill="rgb(var(--color-brand))"
          stroke="rgb(var(--color-surface))"
          strokeWidth="2"
        />
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="rgb(var(--color-ink-subtle))" strokeDasharray="3 3" />
            <circle
              cx={x(hover)}
              cy={y(data[hover].price)}
              r="5"
              fill="rgb(var(--color-brand))"
              stroke="rgb(var(--color-surface))"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
      {hover != null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md bg-navy px-2.5 py-1.5 text-xs text-white shadow-pop"
          style={{ left: `${Math.min(88, Math.max(14, (x(hover) / W) * 100))}%` }}
        >
          <div className="font-semibold">{money(data[hover].price)}</div>
          <div className="text-[10px] text-white/70">{fmtDate(data[hover].date)}</div>
        </div>
      )}
    </div>
  );
}

export default function PriceHistoryModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [range, setRange] = useState(90);
  const { get, save: saveAlert, remove } = useAlerts();
  const existing = get(product.id);
  const [target, setTarget] = useState<string | number>(
    () => existing?.target ?? Math.round((product.bestPrice * 0.93) / 100) * 100,
  );
  const [anyStore, setAnyStore] = useState(existing?.anyStore ?? true);
  const [editing, setEditing] = useState(false);
  const saved = !!existing && !editing;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const data = useMemo(() => (product.priceHistory || []).slice(-(range + 1)), [product, range]);
  const hasHistory = data.length > 1;
  const prices = hasHistory ? data.map((d) => d.price) : [product.bestPrice];
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
  const now = product.bestPrice;
  const verdict =
    now <= low * 1.02
      ? (['Great time to buy', 'Near the lowest price in this period', TrendingDown, 'text-success bg-success/10'] as const)
      : now < avg
        ? (['Good price', 'Below the average for this period', TrendingDown, 'text-brand bg-brand-soft'] as const)
        : (['Consider waiting', 'Above the average for this period', TrendingUp, 'text-warning bg-warning/10'] as const);
  const [vTitle, vSub, VIcon, vTone] = verdict;

  const save = (e: FormEvent) => {
    e.preventDefault();
    saveAlert(product, target, anyStore);
    setEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ph-title">
      <div className="absolute inset-0 animate-fade-in bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl animate-slide-up flex-col overflow-hidden rounded-t-2xl border border-border bg-surface shadow-pop sm:rounded-2xl">
        <div className="flex items-center gap-3 border-b border-border p-4">
          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-surface-2">
            <ProductImage product={product} pad="p-1" className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="ph-title" className="truncate text-sm font-semibold text-ink sm:text-base">
              {product.title}
            </h2>
            <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
              Now <b className="text-ink">{money(now)}</b> on <StoreBadge id={product.bestStore} size="xs" />
              {STORES[product.bestStore].name}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost h-9 w-9 p-0" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5">
          {hasHistory ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className={cx('flex items-center gap-2 rounded-md px-3 py-2', vTone)}>
                  <VIcon size={18} />
                  <div>
                    <p className="text-sm font-semibold leading-tight">{vTitle}</p>
                    <p className="text-[11px] opacity-80">{vSub}</p>
                  </div>
                </div>
                <div className="flex rounded-md bg-surface-2 p-0.5" role="group" aria-label="Range">
                  {RANGES.map((r) => (
                    <button
                      key={r.d}
                      onClick={() => setRange(r.d)}
                      aria-pressed={range === r.d}
                      className={cx(
                        'rounded-sm px-3 py-1 text-xs font-semibold transition',
                        range === r.d ? 'bg-surface text-brand shadow-card' : 'text-ink-subtle hover:text-ink',
                      )}
                    >
                      {r.l}
                    </button>
                  ))}
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ['Current', now, Minus],
                    ['Lowest', low, TrendingDown],
                    ['Average', avg, Minus],
                    ['Highest', high, TrendingUp],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="rounded-md bg-surface-2 px-3 py-2">
                    <dt className="text-[11px] text-ink-subtle">{k}</dt>
                    <dd className={cx('text-sm font-bold tabular-nums', k === 'Lowest' ? 'text-success' : 'text-ink')}>
                      {money(v)}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4">
                <Chart data={data} />
              </div>
              <p className="mt-1 text-[10px] text-ink-subtle">Lowest price across tracked stores per day · demo data</p>
            </>
          ) : (
            <div className="rounded-lg bg-surface-2 p-4 text-sm">
              <p className="font-semibold text-ink">No price history yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                This is a live price from {product.offers.map((o) => STORES[o.store].name).join(' and ')}. The stores' APIs only give today's price, so a history needs FindIt to record prices over time first.
              </p>
            </div>
          )}

          <div className="mt-5 rounded-lg border border-border p-4">
            {saved && existing ? (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <CheckCircle2 size={22} className="shrink-0 text-success" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">Alert set for {money(existing.target)}</p>
                  <p className="text-xs text-ink-muted">
                    When {existing.anyStore ? 'any store' : STORES[existing.store].name} drops to that price, it shows under{' '}
                    <Link to={routePath('alerts')} onClick={onClose} className="underline hover:text-ink">
                      Price alerts
                    </Link>{' '}
                    and on the bell icon.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditing(true)} className="btn-outline px-3 py-2 text-xs">
                    Edit
                  </button>
                  <button onClick={() => remove(product.id)} className="btn-ghost px-3 py-2 text-xs">
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={save}>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <BellRing size={16} className="text-brand" />
                  Set a price-drop alert
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <label className="text-xs text-ink-muted">
                    Alert me when the price is at or below (₹)
                    <input
                      type="number"
                      required
                      min={1}
                      className="input mt-1"
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    />
                  </label>
                  <button className="btn-primary">{existing ? 'Update alert' : 'Create alert'}</button>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      className="accent-[rgb(var(--color-brand))]"
                      checked={anyStore}
                      onChange={(e) => setAnyStore(e.target.checked)}
                    />
                    Any store (not just {STORES[product.bestStore].name})
                  </label>
                  <span className="flex gap-1.5">
                    {[0.95, 0.9, 0.85].map((f) => (
                      <button
                        type="button"
                        key={f}
                        onClick={() => setTarget(Math.round((now * f) / 100) * 100)}
                        className="rounded-pill bg-surface-2 px-2 py-0.5 hover:text-brand"
                      >
                        −{Math.round((1 - f) * 100)}%
                      </button>
                    ))}
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
