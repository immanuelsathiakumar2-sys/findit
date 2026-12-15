import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { LayoutGrid, ChevronDown, ChevronRight, ArrowRight, Laptop, Smartphone, Headphones, Cpu, Trophy, Star, TrendingDown, BadgeCheck } from 'lucide-react';
import { CATEGORIES, PRODUCTS } from '../data/products';
import { money, cx } from '../lib/format';
import { ProductImage } from './ui';

const CAT_ICONS = { electronics: Cpu, laptops: Laptop, smartphones: Smartphone, audio: Headphones };
const MENU_CATS = CATEGORIES.filter((c) => c.id !== 'electronics');

/** Price bands per category, in INR. */
const PRICE_BANDS = {
  laptops: [[0, 50000], [50000, 80000], [80000, 120000], [120000, Infinity]],
  smartphones: [[0, 30000], [30000, 70000], [70000, Infinity]],
  audio: [[0, 5000], [5000, 20000], [20000, Infinity]],
};
/** Which spec groups each category shows, besides brand and price. */
const SPEC_GROUPS = {
  laptops: ['RAM', 'Processor'],
  smartphones: ['RAM', 'Storage'],
  audio: ['Type', 'Noise Cancelling'],
};
const PICKS = [
  { id: 'best-value', label: 'Best Value', Icon: Trophy },
  { id: 'highest-rated', label: 'Highest Rated', Icon: Star },
  { id: 'price-drop', label: 'Price Drop', Icon: TrendingDown },
  { id: 'verified', label: 'Verified Reviews', Icon: BadgeCheck },
];

const bandLabel = ([lo, hi]) => (lo === 0 ? `Under ${money(hi)}` : hi === Infinity ? `Above ${money(lo)}` : `${money(lo)} – ${money(hi)}`);

/** Menu contents for one category, built from the catalogue so counts are real. */
function useMenu(catId) {
  return useMemo(() => {
    const items = PRODUCTS.filter((p) => p.category === catId);
    const values = (key) => {
      const c = {};
      items.forEach((p) => { const v = p.specs[key]; if (v) c[v] = (c[v] || 0) + 1; });
      return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], undefined, { numeric: true })).slice(0, 6);
    };
    const featured = [...items].sort((a, b) => b.match - a.match)[0];
    return {
      count: items.length,
      brands: values('Brand'),
      specs: (SPEC_GROUPS[catId] || []).map((k) => ({ key: k, values: values(k).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true })) })).filter((g) => g.values.length > 1),
      prices: (PRICE_BANDS[catId] || []).map((b) => ({ band: b, n: items.filter((p) => p.bestPrice >= b[0] && p.bestPrice < b[1]).length })).filter((x) => x.n),
      picks: PICKS.map((t) => ({ ...t, n: items.filter((p) => p.tags.includes(t.id)).length })).filter((x) => x.n),
      featured,
    };
  }, [catId]);
}

/**
 * Category strip + mega menu. On devices with a mouse the menu opens when the pointer rests on
 * "All categories" or any category pill, and closes shortly after it leaves. On touch screens,
 * "All categories" opens it with a tap (there is no hover), and pills search straight away.
 * Every link searches the category with that filter already applied.
 */
export default function CategoryMenu({ activeCategory, onSearch, onBrowse }) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState(MENU_CATS[0].id);
  const timer = useRef(null);
  const wrapRef = useRef(null);
  const panelId = useId();

  const later = (fn, ms) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  const hoverOpen = (e, id) => {
    if (e.pointerType !== 'mouse') return;
    if (id) setCat(id);
    later(() => setOpen(true), open ? 0 : 120); // a short delay, so passing the pointer over the strip doesn't flash the menu
  };
  const hoverClose = (e) => { if (e.pointerType === 'mouse') later(() => setOpen(false), 220); };
  const keep = () => clearTimeout(timer.current);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onDoc = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    // backup for fast pointer flicks that skip pointerleave
    const onMove = (e) => { if (e.pointerType === 'mouse' && !wrapRef.current?.contains(e.target)) later(() => setOpen(false), 220); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('pointermove', onMove);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDoc); document.removeEventListener('pointermove', onMove); };
  }, [open]);

  const go = (q, preset) => { setOpen(false); onBrowse(q, preset); };

  return (
    <div ref={wrapRef} className="relative" onPointerLeave={hoverClose} onPointerEnter={keep}>
      <nav className="mx-auto flex max-w-[1240px] items-center gap-2 overflow-x-auto px-4 pb-4 no-scrollbar lg:px-6" aria-label="Categories">
        <button
          onPointerEnter={(e) => hoverOpen(e)}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open} aria-controls={panelId} aria-haspopup="true"
          className={cx('inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition',
            open ? 'bg-ink text-bg' : 'bg-surface-2 text-ink hover:bg-border/70')}>
          <LayoutGrid size={16} strokeWidth={1.6} />All categories
          <ChevronDown size={14} className={cx('transition', open && 'rotate-180')} />
        </button>
        <span className="h-5 w-px shrink-0 bg-border" aria-hidden />
        {CATEGORIES.map((c) => {
          const Icon = CAT_ICONS[c.id];
          const active = activeCategory === c.id;
          return (
            <button key={c.id} onClick={() => { setOpen(false); onSearch(c.query); }}
              onPointerEnter={(e) => hoverOpen(e, c.id === 'electronics' ? null : c.id)}
              className={cx('inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2 text-sm transition',
                active ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-ink-muted hover:text-ink',
                open && cat === c.id && !active && 'text-ink ring-1 ring-inset ring-ink/20')}>
              <Icon size={16} strokeWidth={1.6} />{c.label}
            </button>
          );
        })}
      </nav>

      {open && (
        <div id={panelId} role="region" aria-label="All categories"
          className="absolute inset-x-0 top-full z-40 animate-fade-in border-y border-border bg-surface shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
          <div className="mx-auto grid max-h-[calc(100vh-170px)] max-w-[1240px] overflow-y-auto md:grid-cols-[220px_1fr]">
            {/* category list: hover (or tap) to switch */}
            <ul className="flex gap-1 overflow-x-auto border-b border-border p-3 no-scrollbar md:flex-col md:border-b-0 md:border-r md:py-5 md:pl-4 lg:pl-6" role="tablist" aria-orientation="vertical">
              {MENU_CATS.map((c) => {
                const Icon = CAT_ICONS[c.id];
                const on = cat === c.id;
                return (
                  <li key={c.id} className="shrink-0">
                    <button role="tab" aria-selected={on}
                      onPointerEnter={(e) => e.pointerType === 'mouse' && setCat(c.id)}
                      onFocus={() => setCat(c.id)}
                      onClick={() => setCat(c.id)}
                      className={cx('flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition',
                        on ? 'bg-surface-2 font-medium text-ink' : 'text-ink-muted hover:text-ink')}>
                      <Icon size={18} strokeWidth={1.6} />
                      <span className="flex-1">{c.label}</span>
                      <ChevronRight size={14} className={cx('hidden md:block', on ? 'text-ink' : 'text-transparent')} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <MenuPanel key={cat} catId={cat} onGo={go} />
          </div>
        </div>
      )}
    </div>
  );
}

function MenuPanel({ catId, onGo }) {
  const m = useMenu(catId);
  const c = MENU_CATS.find((x) => x.id === catId);
  const q = c.query;
  return (
    <div className="grid gap-6 p-4 sm:grid-cols-2 md:p-6 lg:grid-cols-[1fr_1fr_1fr_240px] lg:pr-6">
      <Group title="Shop by brand">
        {m.brands.map(([b, n]) => <Item key={b} onClick={() => onGo(q, { specs: { Brand: [b] } })} n={n}>{b}</Item>)}
      </Group>
      <Group title="Price">
        {m.prices.map(({ band, n }) => <Item key={band[0]} onClick={() => onGo(q, { price: band })} n={n}>{bandLabel(band)}</Item>)}
      </Group>
      {m.specs.map((g) => (
        <Group key={g.key} title={g.key === 'Noise Cancelling' ? 'Noise cancelling' : g.key}>
          {g.values.map(([v, n]) => <Item key={v} onClick={() => onGo(q, { specs: { [g.key]: [v] } })} n={n}>{v}</Item>)}
        </Group>
      ))}
      <Group title="AI picks">
        {m.picks.map(({ id, label, Icon, n }) => (
          <Item key={id} onClick={() => onGo(q, { tags: [id] })} n={n}><Icon size={14} className="text-ink-subtle" />{label}</Item>
        ))}
      </Group>

      {m.featured && (
        <div className="flex flex-col rounded-lg bg-surface-2 p-4 sm:col-span-2 lg:col-span-1 lg:col-start-4 lg:row-span-2 lg:row-start-1">
          <p className="text-xs font-medium text-ink-subtle">Top match in {c.label}</p>
          <button onClick={() => onGo(q)} className="mt-3 block aspect-[4/3] w-full overflow-hidden rounded-md bg-surface">
            <ProductImage product={m.featured} pad="p-3" className="h-full w-full" />
          </button>
          <p className="mt-3 line-clamp-2 text-sm font-medium text-ink">{m.featured.title}</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-ink">{money(m.featured.bestPrice)}</p>
          <button onClick={() => onGo(q)} className="btn-primary mt-auto w-full py-2.5 text-sm max-lg:mt-4">
            See all {m.count} {c.label.toLowerCase()}<ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

function Group({ title, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-subtle">{title}</p>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

function Item({ onClick, n, children }) {
  return (
    <li>
      <button onClick={onClick} className="group flex w-full items-center gap-2 rounded-sm py-1.5 text-left text-sm text-ink-muted transition hover:text-ink">
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate group-hover:underline">{children}</span>
        {n != null && <span className="text-xs text-ink-subtle">{n}</span>}
      </button>
    </li>
  );
}
