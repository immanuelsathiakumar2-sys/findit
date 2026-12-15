import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import Header from './components/Header';
import Hero, { buildDeals } from './components/Hero';
import Filters, { FilterBar } from './components/Filters';
import MobileFilters from './components/MobileFilters';
import ProductCard, { SkeletonCard } from './components/ProductCard';
import ProductDetail from './components/ProductDetail';
import { ResultsHeader, ActiveFilters, EmptyState, priceChipLabel } from './components/Results';
import CompareDrawer from './components/CompareDrawer';
import PriceHistoryModal from './components/PriceHistoryModal';
import Footer from './components/Footer';
import Home from './components/Home';
import { useSearch, useNow } from './hooks/useSearch';
import { useDeals } from './hooks/useDeals';
import { STORES } from './data/stores';
import { CATEGORIES, PRODUCTS } from './data/products';
import { applyFilters, activeChips, buildFacets, emptyFilters, priceBounds, removeChip } from './lib/filters';
import { cx } from './lib/format';
import { recallProducts } from './lib/api';
import { parseHash } from './lib/route';
import { useAlerts, isReached } from './hooks/useAlerts';
import { DealsPage, AlertsPage, AccountPage, AboutPage, HowItWorksPage, DisclosurePage, PrivacyPage, ProductNotFound } from './components/Pages';

const SAVED_KEY = 'findit:saved';
const urlQuery = () => { try { return new URLSearchParams(location.search).get('q') || ''; } catch { return ''; } };
// the site always opens on the home page; search results live on ?q=…#/search
const initialQuery = () => (parseHash().name === 'search' ? urlQuery() || 'electronics' : '');

function useSaved() {
  const [saved, setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || []; } catch { return []; } });
  const toggle = (id) => setSaved((s) => {
    const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch {}
    return next;
  });
  return [saved, toggle];
}

export default function App() {
  const [query, setQuery] = useState(initialQuery);
  const [nonce, setNonce] = useState(0); // bump to re-scan the same query
  const search = useSearch(query, nonce);
  const now = useNow();

  const [filters, setFilters] = useState(emptyFilters());
  const [sort, setSort] = useState('match');
  const [view, setView] = useState('grid');
  const [mobileFilters, setMobileFilters] = useState(false);
  const [compare, setCompare] = useState([]);
  const [historyFor, setHistoryFor] = useState(null);
  const [saved, toggleSaved] = useSaved();
  const [savedOnly, setSavedOnly] = useState(false);
  const [route, setRoute] = useState(() => { try { return parseHash(); } catch { return { name: 'home' }; } });
  const detailId = route.name === 'product' ? route.id : null;
  const deals = useDeals();

  // every view has its own URL (#/, #/search, #p-<id>, #/deals …) so it can be bookmarked and the back button works
  useEffect(() => {
    const onNav = () => {
      setRoute(parseHash());
      const q = urlQuery();
      if (q) setQuery(q);
    };
    window.addEventListener('hashchange', onNav);
    window.addEventListener('popstate', onNav);
    return () => { window.removeEventListener('hashchange', onNav); window.removeEventListener('popstate', onNav); };
  }, []);
  // remember the list a product was opened from, so "back" returns there
  const lastList = useRef('');
  useEffect(() => { if (route.name !== 'product') lastList.current = route.name === 'home' ? '' : location.hash; }, [route]);
  const openDetail = (p) => { try { location.hash = `p-${p.id}`; } catch { setRoute({ name: 'product', id: p.id }); } };
  const goHome = () => { try { history.pushState(null, '', location.pathname); } catch {} setSavedOnly(false); setRoute({ name: 'home' }); };
  const closeDetail = () => {
    if (!lastList.current) return goHome();
    try { location.hash = lastList.current; } catch { setRoute(parseHash(lastList.current)); }
  };

  // every product we can show by id: demo catalog + live results seen in the last 24 h
  const catalog = useMemo(() => {
    const map = new Map(PRODUCTS.map((p) => [p.id, p]));
    recallProducts().forEach((p) => map.set(p.id, p));
    deals.items.forEach((p) => map.set(p.id, p));
    search.items.forEach((p) => map.set(p.id, p));
    return map;
  }, [search.items, deals.items]);
  const items = savedOnly ? saved.map((id) => catalog.get(id)).filter(Boolean) : search.items;
  const category = savedOnly ? 'mixed' : search.category;
  const bounds = useMemo(() => priceBounds(items), [items]);
  const facets = useMemo(() => buildFacets(items, category), [items, category]);

  // new result set => reset filters to its bounds
  useEffect(() => { setFilters(emptyFilters(bounds)); }, [bounds[0], bounds[1], savedOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  // a category-menu pick ("Laptops · 16 GB RAM") applies its filter once that search has results
  const [preset, setPreset] = useState(null);
  useEffect(() => {
    if (!preset || savedOnly || search.status !== 'done' || search.query !== query) return;
    const base = emptyFilters(bounds);
    const [lo, hi] = preset.price || base.price;
    setFilters({
      ...base,
      ...(preset.price && { price: [Math.max(lo, bounds[0]), Math.min(hi, bounds[1])] }),
      ...(preset.specs && { specs: preset.specs }),
      ...(preset.tags && { tags: preset.tags }),
      ...(preset.stores && { stores: preset.stores }),
    });
    setPreset(null);
  }, [preset, search.status, search.query, query, bounds[0], bounds[1], savedOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSearch = useCallback((q, filterPreset = null) => {
    setQuery(q);
    setPreset(filterPreset ? { ...filterPreset } : null);
    setCompare([]);
    setSavedOnly(false);
    setRoute({ name: 'search' });
    try {
      const url = new URL(location.href);
      url.searchParams.set('q', q);
      url.hash = '/search';
      if (url.href !== location.href) history.pushState(null, '', url);
    } catch { /* sandboxed previews may block history updates */ }
  }, []);

  const results = useMemo(() => applyFilters(items, filters, sort), [items, filters, sort]);
  const chips = activeChips(filters, bounds, STORES);
  const clearAll = () => setFilters(emptyFilters(bounds));
  const loading = !savedOnly && search.status === 'loading';

  const toggleCompare = (id) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id]));
  const compared = compare.map((id) => catalog.get(id)).filter(Boolean);

  const activeCategory = savedOnly ? null : CATEGORIES.find((c) => c.query === query.trim().toLowerCase())?.id
    ?? (search.category !== 'mixed' ? search.category : null);
  const catLabel = { laptops: 'Laptops', smartphones: 'Smartphones', audio: 'Audio' }[search.category] || 'All products';

  const cardProps = (p) => ({
    compared: compare.includes(p.id), compareFull: compare.length >= 4, onCompare: toggleCompare,
    onHistory: setHistoryFor, onOpen: openDetail, saved: saved.includes(p.id), onSave: toggleSaved,
  });

  const filterPanel = <Filters filters={filters} setFilters={setFilters} bounds={bounds} facets={facets} items={items} />;
  const resultDeals = useMemo(() => (!loading && !savedOnly ? buildDeals(results) : []), [loading, savedOnly, results]);
  const detail = detailId && catalog.get(detailId);
  const { alerts } = useAlerts();
  const reachedAlerts = alerts.filter((a) => isReached(a, catalog.get(a.id))).length;
  const showSaved = () => {
    setSavedOnly(true); setRoute({ name: 'search' });
    try { const url = new URL(location.href); url.hash = '/search'; history.pushState(null, '', url); } catch {}
  };
  const page = route.name;
  const PAGE_VIEWS = {
    home: () => <Home deals={deals} now={now} cardProps={cardProps} onOpen={openDetail} onHistory={setHistoryFor} onSearch={onSearch} />,
    deals: () => <DealsPage deals={deals} now={now} cardProps={cardProps} />,
    alerts: () => <AlertsPage catalog={catalog} onOpen={openDetail} onHistory={setHistoryFor} />,
    account: () => <AccountPage saved={saved} catalog={catalog} onShowSaved={showSaved} onSearch={onSearch} />,
    about: () => <AboutPage />,
    'how-it-works': () => <HowItWorksPage anchor={route.anchor} />,
    disclosure: () => <DisclosurePage />,
    privacy: () => <PrivacyPage />,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header query={page === 'search' ? query : ''} onSearch={onSearch} onHome={goHome} status={page === 'search' ? search.status : 'done'} scanned={search.scanned} stores={search.stores} failed={search.failed}
        activeCategory={detail ? detail.category : PAGE_VIEWS[page] ? null : activeCategory} wishlistCount={saved.length} alertCount={alerts.length} alertsReached={reachedAlerts} page={page}
        onShowSaved={() => (savedOnly && page === 'search' ? setSavedOnly(false) : showSaved())}
        savedActive={savedOnly && page === 'search'} />

      {PAGE_VIEWS[page] ? PAGE_VIEWS[page]() : page === 'product' && !detail ? <ProductNotFound /> : detail ? (
        <main className="flex-1 pb-16">
          <ProductDetail product={detail} onBack={closeDetail} onCategory={(c) => onSearch(CATEGORIES.find((x) => x.id === c)?.query || c)}
            onHistory={setHistoryFor} saved={saved.includes(detail.id)} onSave={toggleSaved} cardProps={cardProps}
            similar={(detail.live ? search.items : PRODUCTS).filter((p) => p.category === detail.category && p.id !== detail.id).sort((a, b) => b.match - a.match).slice(0, 4)} />
        </main>
      ) : (
        <>
          {resultDeals.length > 0 && <Hero deals={resultDeals} onOpen={openDetail} onHistory={setHistoryFor} />}

          <main className={cx('mx-auto w-full max-w-[1240px] flex-1 px-4 lg:px-6', compared.length > 1 ? 'pb-28' : 'pb-16')}>
            <nav className="flex items-center gap-2 py-6 text-sm text-ink-subtle sm:py-8" aria-label="Breadcrumb">
              <button onClick={goHome} className="hover:text-ink">Home</button><ChevronRight size={14} />
              <span>{savedOnly ? 'Saved' : 'Catalog'}</span><ChevronRight size={14} />
              <span className="text-ink">{savedOnly ? 'Saved products' : catLabel}</span>
            </nav>

            <div>
              <div className="min-w-0 flex-1 space-y-5">
                <ResultsHeader
                  count={results.length} total={items.length} query={query} updatedAt={savedOnly ? null : search.updatedAt} now={now}
                  storeCount={search.stores.length || 5} notice={savedOnly ? null : search.notice}
                  title={savedOnly ? 'Saved products' : null}
                  view={view} setView={setView} sort={sort} setSort={setSort} loading={loading}
                  onRefresh={() => setNonce((n) => n + 1)} onOpenFilters={() => setMobileFilters(true)} filterCount={chips.length}
                />
                <div className="hidden md:block">
                  <FilterBar filters={filters} setFilters={setFilters} bounds={bounds} facets={facets} items={items} loading={loading} />
                </div>
                {!loading && <ActiveFilters chips={chips} onRemove={(k) => setFilters((f) => removeChip(f, k, bounds))} onClear={clearAll} priceLabel={priceChipLabel(filters.price)} />}

                {loading ? (
                  <Grid view={view} wide>{Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} view={view} />)}</Grid>
                ) : results.length ? (
                  <Grid view={view} wide>
                    {results.map((p) => <ProductCard key={p.id} p={p} view={view} {...cardProps(p)} />)}
                  </Grid>
                ) : savedOnly && !items.length ? (
                  <EmptyState saved onSearch={onSearch} />
                ) : (
                  <EmptyState query={query} filtered={items.length > 0} onClear={clearAll} onSearch={onSearch} />
                )}
              </div>
            </div>
          </main>
        </>
      )}

      <Footer onStore={(id) => onSearch('electronics', { stores: [id] })} />

      <MobileFilters open={mobileFilters} onClose={() => setMobileFilters(false)} onClear={clearAll} resultCount={results.length}>{filterPanel}</MobileFilters>
      <CompareDrawer products={compared} onRemove={toggleCompare} onClear={() => setCompare([])} />
      {historyFor && <PriceHistoryModal product={historyFor} onClose={() => setHistoryFor(null)} />}
    </div>
  );
}

function Grid({ view, wide, children }) {
  return (
    <div className={cx('grid gap-4', view === 'list' ? 'grid-cols-1' : cx('grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-3', wide && 'lg:grid-cols-3 xl:grid-cols-4'))}>
      {children}
    </div>
  );
}
