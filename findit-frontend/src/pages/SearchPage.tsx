import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Hero, { buildDeals } from '../components/Hero';
import Filters, { FilterBar } from '../components/Filters';
import MobileFilters from '../components/MobileFilters';
import ProductCard, { SkeletonCard } from '../components/ProductCard';
import { ResultsHeader, ActiveFilters, EmptyState, priceChipLabel } from '../components/Results';
import { STORES } from '../data/stores';
import { activeChips, removeChip } from '../lib/filters';
import { cx } from '../lib/format';
import { ROUTES } from '../lib/route';
import type { CardActionProps, Facet, FiltersState, Product, SearchState, SortId, ViewMode } from '../types';

interface SearchPageProps {
  query: string;
  savedOnly: boolean;
  search: SearchState;
  now: number;
  items: Product[];
  results: Product[];
  bounds: [number, number];
  facets: Facet[];
  filters: FiltersState;
  setFilters: Dispatch<SetStateAction<FiltersState>>;
  sort: SortId;
  setSort: (s: SortId) => void;
  view: ViewMode;
  setView: (v: ViewMode) => void;
  mobileFilters: boolean;
  setMobileFilters: (open: boolean) => void;
  comparedCount: number;
  onRefresh: () => void;
  onClearAll: () => void;
  onSearch: (q: string) => void;
  onOpen: (p: Product) => void;
  onHistory: (p: Product) => void;
  cardProps: (p: Product) => CardActionProps;
}

export default function SearchPage({
  query,
  savedOnly,
  search,
  now,
  items,
  results,
  bounds,
  facets,
  filters,
  setFilters,
  sort,
  setSort,
  view,
  setView,
  mobileFilters,
  setMobileFilters,
  comparedCount,
  onRefresh,
  onClearAll,
  onSearch,
  onOpen,
  onHistory,
  cardProps,
}: SearchPageProps) {
  const loading = !savedOnly && search.status === 'loading';
  const chips = activeChips(filters, bounds, STORES);
  const catLabel = ({ laptops: 'Laptops', smartphones: 'Smartphones', audio: 'Audio' } as Record<string, string>)[
    search.category
  ] || 'All products';
  const resultDeals = !loading && !savedOnly ? buildDeals(results) : [];
  const filterPanel = <Filters filters={filters} setFilters={setFilters} bounds={bounds} facets={facets} items={items} />;

  return (
    <>
      {resultDeals.length > 0 && <Hero deals={resultDeals} onOpen={onOpen} onHistory={onHistory} />}

      <main className={cx('mx-auto w-full max-w-[1240px] flex-1 px-4 lg:px-6', comparedCount > 1 ? 'pb-28' : 'pb-16')}>
        <nav className="flex items-center gap-2 py-6 text-sm text-ink-subtle sm:py-8" aria-label="Breadcrumb">
          <Link to={ROUTES.home} className="hover:text-ink">
            Home
          </Link>
          <ChevronRight size={14} />
          <span>{savedOnly ? 'Saved' : 'Catalog'}</span>
          <ChevronRight size={14} />
          <span className="text-ink">{savedOnly ? 'Saved products' : catLabel}</span>
        </nav>

        <div>
          <div className="min-w-0 flex-1 space-y-5">
            <ResultsHeader
              count={results.length}
              total={items.length}
              query={query}
              updatedAt={savedOnly ? null : search.updatedAt}
              now={now}
              storeCount={search.stores.length || 5}
              notice={savedOnly ? null : search.notice}
              title={savedOnly ? 'Saved products' : null}
              view={view}
              setView={setView}
              sort={sort}
              setSort={setSort}
              loading={loading}
              onRefresh={onRefresh}
              onOpenFilters={() => setMobileFilters(true)}
              filterCount={chips.length}
            />
            <div className="hidden md:block">
              <FilterBar filters={filters} setFilters={setFilters} bounds={bounds} facets={facets} items={items} loading={loading} />
            </div>
            {!loading && (
              <ActiveFilters
                chips={chips}
                onRemove={(k) => setFilters((f) => removeChip(f, k, bounds))}
                onClear={onClearAll}
                priceLabel={priceChipLabel(filters.price)}
              />
            )}

            {loading ? (
              <Grid view={view} wide>
                {Array.from({ length: 6 }, (_, i) => (
                  <SkeletonCard key={i} view={view} />
                ))}
              </Grid>
            ) : results.length ? (
              <Grid view={view} wide>
                {results.map((p) => (
                  <ProductCard key={p.id} p={p} view={view} {...cardProps(p)} />
                ))}
              </Grid>
            ) : savedOnly && !items.length ? (
              <EmptyState saved onSearch={onSearch} />
            ) : (
              <EmptyState query={query} filtered={items.length > 0} onClear={onClearAll} onSearch={onSearch} />
            )}
          </div>
        </div>
      </main>

      <MobileFilters open={mobileFilters} onClose={() => setMobileFilters(false)} onClear={onClearAll} resultCount={results.length}>
        {filterPanel}
      </MobileFilters>
    </>
  );
}

function Grid({ view, wide, children }: { view: ViewMode; wide?: boolean; children: ReactNode }) {
  return (
    <div
      className={cx(
        'grid items-stretch gap-4',
        view === 'list' ? 'grid-cols-1' : cx('grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-3', wide && 'lg:grid-cols-3 xl:grid-cols-4'),
      )}
    >
      {children}
    </div>
  );
}
