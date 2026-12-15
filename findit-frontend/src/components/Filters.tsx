import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ChevronDown, Star, BadgeCheck, TrendingDown, Trophy, Sparkles, Search, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { STORE_LIST } from '../data/stores';
import { TAGS, RATING_OPTIONS, REVIEW_THRESHOLDS, toggle } from '../lib/filters';
import { money, compact, cx } from '../lib/format';
import { Checkbox, StoreBadge } from './ui';
import type { Facet, FiltersState, Product, TagId } from '../types';

const TAG_ICONS: Record<TagId, LucideIcon> = {
  'best-value': Trophy,
  'highest-rated': Star,
  'price-drop': TrendingDown,
  verified: BadgeCheck,
};

interface SectionProps {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  badge?: number | null;
}

function Section({ title, children, defaultOpen = true, badge }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-border py-5 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between text-left text-base font-medium text-ink"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          {title}
          {badge ? (
            <span className="rounded-[4px] bg-brand px-1.5 text-[10px] font-semibold text-brand-ink">{badge}</span>
          ) : null}
        </span>
        <ChevronDown size={20} strokeWidth={1.5} className={cx('text-ink transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-3 animate-fade-in">{children}</div>}
    </section>
  );
}

interface PriceRangeProps {
  bounds: [number, number];
  value: [number, number];
  onChange: (next: [number, number]) => void;
}

function PriceRange({ bounds, value, onChange }: PriceRangeProps) {
  const [lo, hi] = value;
  const [min, max] = bounds;
  const span = Math.max(1, max - min);
  const step = span > 50000 ? 1000 : 100;
  const [draft, setDraft] = useState<[string | number, string | number]>([lo, hi]);
  useEffect(() => setDraft([lo, hi]), [lo, hi]);

  const commit = (a: string | number, b: string | number) => {
    const nlo = Math.max(min, Math.min(Number(a) || min, hi));
    const nhi = Math.min(max, Math.max(Number(b) || max, nlo));
    onChange([nlo, nhi]);
  };
  const pct = (v: number) => ((v - min) / span) * 100;

  return (
    <div>
      <div className="relative mx-2 h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-pill bg-surface-2" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-pill bg-brand"
          style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={min}
          max={max}
          step={step}
          value={lo}
          onChange={(e) => onChange([Math.min(Number(e.target.value), hi - step), hi])}
          className="range-thumb"
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={min}
          max={max}
          step={step}
          value={hi}
          onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + step)])}
          className="range-thumb"
        />
      </div>
      <div className="mt-3 flex items-center gap-2">
        {([0, 1] as const).map((i) => (
          <label key={i} className="flex-1">
            <span className="mb-1 block text-[11px] text-ink-subtle">{i ? 'Max' : 'Min'}</span>
            <input
              type="number"
              inputMode="numeric"
              className="input px-2 py-1.5 text-xs"
              value={draft[i]}
              onChange={(e) => setDraft(i ? [draft[0], e.target.value] : [e.target.value, draft[1]])}
              onBlur={() => commit(draft[0], draft[1])}
              onKeyDown={(e) => e.key === 'Enter' && commit(draft[0], draft[1])}
            />
          </label>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-subtle">
        {money(min)} – {money(max)} across results
      </p>
    </div>
  );
}

export interface FiltersProps {
  filters: FiltersState;
  setFilters: Dispatch<SetStateAction<FiltersState>>;
  bounds: [number, number];
  facets: Facet[];
  items: Product[];
}

interface FilterGroup {
  id: string;
  title: ReactNode;
  badge: number | null;
  defaultOpen?: boolean;
  content: ReactNode;
}

function useFilterGroups({ filters, setFilters, bounds, facets, items }: FiltersProps): FilterGroup[] {
  const storeCounts = Object.fromEntries(
    STORE_LIST.map((s) => [s.id, items.filter((p) => p.offers.some((o) => o.store === s.id)).length]),
  );
  const tagCounts = Object.fromEntries(TAGS.map((t) => [t.id, items.filter((p) => p.tags.includes(t.id)).length]));
  const set = (patch: Partial<FiltersState>) => setFilters((f) => ({ ...f, ...patch }));
  const groups: FilterGroup[] = [];

  if (bounds[1] > bounds[0]) {
    const priceOn = filters.price[0] > bounds[0] || filters.price[1] < bounds[1];
    groups.push({
      id: 'price',
      title: 'Price',
      badge: priceOn ? 1 : null,
      content: <PriceRange bounds={bounds} value={filters.price} onChange={(price) => set({ price })} />,
    });
  }

  groups.push({
    id: 'rating',
    title: 'Customer rating',
    badge: (filters.rating ? 1 : 0) + (filters.minReviews ? 1 : 0) || null,
    content: (
      <>
        <div className="space-y-1" role="radiogroup" aria-label="Minimum rating">
          {[...RATING_OPTIONS, 0].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2.5 py-1">
              <input
                type="radio"
                name="rating"
                className="peer sr-only"
                checked={filters.rating === r}
                onChange={() => set({ rating: r })}
              />
              <span className="h-4 w-4 rounded-full border border-ink-subtle/60 transition peer-checked:border-[5px] peer-checked:border-brand" />
              {r ? (
                <span className="flex items-center gap-1 text-ink">
                  {r}
                  <Star size={13} className="text-star" fill="currentColor" strokeWidth={0} /> & up
                  <span className="ml-1 text-xs text-ink-subtle">({items.filter((p) => p.rating >= r).length})</span>
                </span>
              ) : (
                <span className="text-ink-muted">Any rating</span>
              )}
            </label>
          ))}
        </div>
        <p className="mb-1.5 mt-3 text-xs font-medium text-ink-muted">Minimum reviews (all stores)</p>
        <div className="flex flex-wrap gap-1.5">
          {REVIEW_THRESHOLDS.map((n) => (
            <button
              key={n}
              onClick={() => set({ minReviews: n })}
              className={cx(
                'rounded-pill px-2.5 py-1 text-xs font-medium transition',
                filters.minReviews === n ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-ink-muted hover:text-brand',
              )}
            >
              {n ? `${compact(n)}+` : 'Any'}
            </button>
          ))}
        </div>
      </>
    ),
  });

  groups.push({
    id: 'stores',
    title: 'Stores',
    badge: filters.stores.length || null,
    content: STORE_LIST.filter((s) => storeCounts[s.id] || filters.stores.includes(s.id) || !items.some((p) => p.live)).map(
      (s) => (
        <Checkbox
          key={s.id}
          checked={filters.stores.includes(s.id)}
          onChange={() => set({ stores: toggle(filters.stores, s.id) })}
          count={storeCounts[s.id]}
        >
          <StoreBadge id={s.id} />
          {s.name}
        </Checkbox>
      ),
    ),
  });

  groups.push({
    id: 'tags',
    title: (
      <span className="flex items-center gap-1.5">
        <Sparkles size={14} className="text-accent" />
        AI picks
      </span>
    ),
    badge: filters.tags.length || null,
    content: TAGS.map((t) => {
      const Icon = TAG_ICONS[t.id];
      return (
        <Checkbox
          key={t.id}
          checked={filters.tags.includes(t.id)}
          onChange={() => set({ tags: toggle(filters.tags, t.id) })}
          count={tagCounts[t.id]}
        >
          <Icon size={14} className="text-ink-subtle" />
          {t.label}
        </Checkbox>
      );
    }),
  });

  facets.forEach((f, i) => {
    const sel = filters.specs[f.key] || [];
    groups.push({
      id: `spec-${f.key}`,
      title: f.key,
      badge: sel.length || null,
      defaultOpen: i < 2,
      content: (
        <FacetList
          facet={f}
          sel={sel}
          onToggle={(value) => set({ specs: { ...filters.specs, [f.key]: toggle(sel, value) } })}
        />
      ),
    });
  });
  return groups;
}

/** Stacked accordion panel (used in the mobile drawer). */
export default function Filters(props: FiltersProps) {
  const groups = useFilterGroups(props);
  return (
    <div className="text-sm">
      {groups.map((g) => (
        <Section key={g.id} title={g.title} badge={g.badge} defaultOpen={g.defaultOpen ?? true}>
          {g.content}
        </Section>
      ))}
    </div>
  );
}

function Badge({ n }: { n: number | null }) {
  return n ? <span className="rounded-[4px] bg-brand px-1.5 text-[10px] font-semibold text-brand-ink">{n}</span> : null;
}

interface FilterDropdownProps {
  group: FilterGroup;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

function FilterDropdown({ group, open, onToggle, onClose }: FilterDropdownProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [alignRight, setAlignRight] = useState(false);
  useEffect(() => {
    if (!open) return;
    const r = ref.current?.getBoundingClientRect();
    setAlignRight(!!r && r.left + 300 > window.innerWidth);
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const active = !!group.badge;
  return (
    <div ref={ref} className="relative">
      <button
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cx(
          'inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition',
          open || active
            ? 'border-ink/40 bg-surface-2 text-ink'
            : 'border-border bg-surface text-ink-muted hover:border-ink/30 hover:text-ink',
        )}
      >
        {group.title}
        <Badge n={group.badge} />
        <ChevronDown size={14} strokeWidth={1.6} className={cx('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={typeof group.title === 'string' ? group.title : 'Filter'}
          className={cx(
            'absolute top-full z-30 mt-2 w-72 animate-fade-in rounded-2xl border border-border bg-surface p-4 text-sm shadow-pop',
            alignRight ? 'right-0' : 'left-0',
          )}
        >
          {group.content}
        </div>
      )}
    </div>
  );
}

/** Row of separate filter dropdowns shown above the results on larger screens. */
export function FilterBar({ loading, ...props }: FiltersProps & { loading?: boolean }) {
  const groups = useFilterGroups(props);
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);
  if (loading && !props.items.length) {
    return (
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton h-9 w-28 rounded-full" />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filters">
      <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
        <SlidersHorizontal size={16} />
        Filters
      </span>
      {groups.map((g) => (
        <FilterDropdown
          key={g.id}
          group={g}
          open={openId === g.id}
          onClose={close}
          onToggle={() => setOpenId((o) => (o === g.id ? null : g.id))}
        />
      ))}
    </div>
  );
}

interface FacetListProps {
  facet: Facet;
  sel: string[];
  onToggle: (value: string) => void;
}

function FacetList({ facet, sel, onToggle }: FacetListProps) {
  const [q, setQ] = useState('');
  const vals = facet.values.filter((v) => v.value.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      {facet.values.length > 5 && (
        <label className="mb-2 flex items-center gap-2 rounded-md bg-surface-2 px-3">
          <Search size={15} className="text-ink-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            aria-label={`Search ${facet.key}`}
            className="h-9 w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        </label>
      )}
      <div className="max-h-56 overflow-y-auto pr-1">
        {vals.map(({ value, count }) => (
          <Checkbox key={value} checked={sel.includes(value)} count={count} onChange={() => onToggle(value)}>
            {value}
          </Checkbox>
        ))}
        {!vals.length && <p className="py-1 text-xs text-ink-subtle">No matches</p>}
      </div>
    </>
  );
}
