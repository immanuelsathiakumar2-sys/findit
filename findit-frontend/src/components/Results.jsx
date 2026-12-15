import { LayoutGrid, List, RefreshCw, X, SearchX, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { SORTS } from '../lib/filters';
import { money, timeAgo, cx } from '../lib/format';

export function ResultsHeader({ count, total, query, title, updatedAt, now, storeCount = 5, notice, view, setView, sort, setSort, loading, onRefresh, onOpenFilters, filterCount }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="truncate text-xl font-medium text-ink sm:text-2xl">
        {title || <>{loading ? 'Searching for ' : 'Results for '}<b className="font-semibold">“{query}”</b></>}
      </h1>
      {notice && <p className="rounded-md bg-surface-2 px-3 py-2 text-xs text-ink-muted" role="status">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-muted">
          {loading ? <span>Comparing prices across {storeCount} store{storeCount === 1 ? '' : 's'}…</span> : (
            <>
              <span>Selected Products: <b className="font-semibold text-ink">{count}</b>{count !== total && <span className="text-ink-subtle"> of {total}</span>}</span>
              {updatedAt && (
                <button onClick={onRefresh} className="inline-flex items-center gap-1.5 text-xs hover:text-ink" title="Re-scan stores">
                  <span className="relative flex h-1.5 w-1.5"><span className="absolute h-full w-full animate-ping rounded-full bg-success opacity-60" /><span className="relative h-1.5 w-1.5 rounded-full bg-success" /></span>
                  Updated {timeAgo(updatedAt, now)}<RefreshCw size={11} />
                </button>
              )}
            </>
          )}
        </p>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button onClick={onOpenFilters} className="btn-outline flex-1 justify-between py-2.5 sm:flex-none md:hidden">
            <span className="flex items-center gap-2">Filters{filterCount > 0 && <span className="rounded-[4px] bg-brand px-1.5 text-[10px] font-semibold text-brand-ink">{filterCount}</span>}</span><SlidersHorizontal size={16} />
          </button>
          <label className="relative flex-1 sm:flex-none">
            <span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-[42px] w-full appearance-none rounded-md border border-border bg-surface py-2 pl-4 pr-10 text-sm text-ink focus:border-ink focus:outline-none sm:w-64">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink" />
          </label>
          <div className="hidden rounded-md border border-border p-0.5 sm:flex" role="group" aria-label="View">
            {[['grid', LayoutGrid], ['list', List]].map(([v, Icon]) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={`${v} view`}
                className={cx('flex h-9 w-9 items-center justify-center rounded-[6px] transition', view === v ? 'bg-brand text-brand-ink' : 'text-ink-subtle hover:text-ink')}>
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ActiveFilters({ chips, onRemove, onClear, priceLabel }) {
  if (!chips.length) return null;
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      <span className="shrink-0 text-xs font-medium text-ink-subtle">Active:</span>
      {chips.map((c) => (
        <span key={c.key} className="inline-flex shrink-0 animate-fade-in items-center gap-1 rounded-md bg-surface-2 py-1 pl-3 pr-1 text-xs font-medium text-ink">
          {c.kind === 'price' ? priceLabel : c.label}
          <button onClick={() => onRemove(c.key)} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-brand hover:text-brand-ink" aria-label={`Remove ${c.kind === 'price' ? 'price' : c.label} filter`}><X size={12} /></button>
        </span>
      ))}
      <button onClick={onClear} className="shrink-0 px-2 text-xs font-semibold text-ink-muted underline-offset-2 hover:text-ink hover:underline">Clear all</button>
    </div>
  );
}

export function EmptyState({ query, filtered, saved, onClear, onSearch }) {
  const title = saved ? 'No saved products yet' : filtered ? 'No products match these filters' : `No results for “${query}”`;
  const body = saved ? 'Tap the heart on any product to keep it here and watch its price.'
    : filtered ? 'Try widening the price range or removing a filter or two.'
    : 'We scanned every store but came up empty. Check the spelling or try a broader term.';
  return (
    <div className="flex flex-col items-center rounded-lg bg-surface-2 px-6 py-16 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-surface text-ink"><SearchX size={34} strokeWidth={1.5} /></span>
      <h2 className="mt-5 text-xl font-medium text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {filtered && !saved ? <button onClick={onClear} className="btn-primary">Clear all filters</button> : (
          ['laptop', 'gaming laptop', 'smartphone', 'headphones'].map((s) => (
            <button key={s} onClick={() => onSearch(s)} className="btn-outline px-4">{s}</button>
          ))
        )}
      </div>
    </div>
  );
}

export const priceChipLabel = (p) => `${money(p[0])} – ${money(p[1])}`;
