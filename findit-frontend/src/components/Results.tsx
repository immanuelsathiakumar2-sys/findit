import { LayoutGrid, List, RefreshCw, X, SearchX, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { SORTS } from '../lib/filters';
import { money, timeAgo, cx } from '../lib/format';
import type { FilterChip, SortId, ViewMode } from '../types';

interface ResultsHeaderProps {
  count: number;
  total: number;
  query: string;
  title?: string | null;
  updatedAt: number | null;
  now: number;
  storeCount?: number;
  notice?: string | null;
  view: ViewMode;
  setView: (v: ViewMode) => void;
  sort: SortId;
  setSort: (s: SortId) => void;
  loading: boolean;
  onRefresh: () => void;
  onOpenFilters: () => void;
  filterCount: number;
}

export function ResultsHeader({
  count,
  total,
  query,
  title,
  updatedAt,
  now,
  storeCount = 5,
  notice,
  view,
  setView,
  sort,
  setSort,
  loading,
  onRefresh,
  onOpenFilters,
  filterCount,
}: ResultsHeaderProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="truncate text-xl font-light tracking-tight text-ink sm:text-2xl">
            {title || (
              <>
                {loading ? 'Searching for ' : 'Results for '}
                <b className="font-semibold">“{query}”</b>
              </>
            )}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-ink-muted sm:text-sm">
            {loading ? (
              <span>
                Comparing prices across {storeCount} store{storeCount === 1 ? '' : 's'}…
              </span>
            ) : (
              <>
                <span>
                  Selected Products: <b className="font-semibold text-ink">{count}</b>
                  {count !== total && <span className="text-ink-subtle"> of {total}</span>}
                </span>
                {updatedAt && (
                  <button
                    onClick={onRefresh}
                    className="inline-flex items-center gap-1.5 text-xs hover:text-ink"
                    title="Re-scan stores"
                  >
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute h-full w-full animate-ping rounded-full bg-success opacity-60" />
                      <span className="relative h-1.5 w-1.5 rounded-full bg-success" />
                    </span>
                    Updated {timeAgo(updatedAt, now)}
                    <RefreshCw size={11} />
                  </button>
                )}
              </>
            )}
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button onClick={onOpenFilters} className="btn-outline flex-1 justify-between py-2 sm:flex-none md:hidden">
            <span className="flex items-center gap-2">
              Filters
              {filterCount > 0 && (
                <span className="rounded-full bg-brand px-1.5 text-[10px] font-semibold text-brand-ink">
                  {filterCount}
                </span>
              )}
            </span>
            <SlidersHorizontal size={15} />
          </button>
          <label className="relative flex-1 sm:flex-none">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortId)}
              className="h-10 w-full appearance-none rounded-full border border-border bg-surface-2/80 py-2 pl-4 pr-9 text-xs font-medium text-ink focus:border-ink/40 focus:outline-none sm:w-56 sm:text-sm"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          </label>
          <div className="hidden rounded-full border border-border bg-surface-2/80 p-0.5 sm:flex" role="group" aria-label="View">
            {(
              [
                ['grid', LayoutGrid],
                ['list', List],
              ] as const
            ).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                aria-label={`${v} view`}
                className={cx(
                  'flex h-8 w-8 items-center justify-center rounded-full transition',
                  view === v ? 'bg-surface text-ink shadow-card' : 'text-ink-subtle hover:text-ink',
                )}
              >
                <Icon size={15} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {notice && (
        <p className="rounded-xl border border-border bg-surface-2 px-3.5 py-2 text-xs text-ink-muted" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}

interface ActiveFiltersProps {
  chips: FilterChip[];
  onRemove: (key: string) => void;
  onClear: () => void;
  priceLabel: string;
}

export function ActiveFilters({ chips, onRemove, onClear, priceLabel }: ActiveFiltersProps) {
  if (!chips.length) return null;
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      <span className="shrink-0 text-xs font-medium text-ink-subtle">Active:</span>
      {chips.map((c) => (
        <span
          key={c.key}
          className="inline-flex shrink-0 animate-fade-in items-center gap-1.5 rounded-full border border-border bg-surface-2 py-1 pl-3 pr-1.5 text-xs font-medium text-ink"
        >
          {c.kind === 'price' ? priceLabel : c.label}
          <button
            onClick={() => onRemove(c.key)}
            className="flex h-4 w-4 items-center justify-center rounded-full text-ink-muted hover:bg-brand hover:text-brand-ink"
            aria-label={`Remove ${c.kind === 'price' ? 'price' : c.label} filter`}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <button
        onClick={onClear}
        className="shrink-0 px-2 text-xs font-semibold text-ink-muted underline-offset-2 hover:text-ink hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}

interface EmptyStateProps {
  query?: string;
  filtered?: boolean;
  saved?: boolean;
  onClear?: () => void;
  onSearch: (q: string) => void;
}

export function EmptyState({ query, filtered, saved, onClear, onSearch }: EmptyStateProps) {
  const title = saved
    ? 'No saved products yet'
    : filtered
      ? 'No products match these filters'
      : `No results for “${query}”`;
  const body = saved
    ? 'Tap the heart on any product to keep it here and watch its price.'
    : filtered
      ? 'Try widening the price range or removing a filter or two.'
      : 'We scanned every store but came up empty. Check the spelling or try a broader term.';
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface-2 text-ink">
        <SearchX size={28} strokeWidth={1.5} />
      </span>
      <h2 className="mt-5 text-xl font-medium text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {filtered && !saved && onClear ? (
          <button onClick={onClear} className="btn-primary">
            Clear all filters
          </button>
        ) : (
          ['laptop', 'gaming laptop', 'smartphone', 'headphones'].map((s) => (
            <button key={s} onClick={() => onSearch(s)} className="btn-outline px-4">
              {s}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export const priceChipLabel = (p: [number, number]): string => `${money(p[0])} – ${money(p[1])}`;
