import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from './components/Header';
import CompareDrawer from './components/CompareDrawer';
import PriceHistoryModal from './components/PriceHistoryModal';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import ProductPage from './pages/ProductPage';
import DealsPage from './pages/DealsPage';
import AlertsPage from './pages/AlertsPage';
import AccountPage from './pages/AccountPage';
import LoginPage from './pages/LoginPage';
import AboutPage from './pages/AboutPage';
import HowItWorksPage from './pages/HowItWorksPage';
import DisclosurePage from './pages/DisclosurePage';
import PrivacyPage from './pages/PrivacyPage';
import { useSearch, useNow } from './hooks/useSearch';
import { useDeals } from './hooks/useDeals';
import { useAlerts, isReached } from './hooks/useAlerts';
import { useAuth } from './hooks/useAuth';
import { STORES } from './data/stores';
import { CATEGORIES, PRODUCTS } from './data/products';
import { applyFilters, buildFacets, emptyFilters, priceBounds } from './lib/filters';
import { recallProducts } from './lib/api';
import { SAVED_EVT, SAVED_KEY, pushSaved, readList, writeList } from './lib/account';
import { productPath, ROUTES, searchPath, type AppPage } from './lib/route';
import type { CardActionProps, FilterPreset, FiltersState, Product, SortId, ViewMode } from './types';

function useSaved(): [string[], (id: string) => void] {
  const [saved, setSaved] = useState<string[]>(() => readList<string>(SAVED_KEY));
  useEffect(() => {
    const sync = () => setSaved(readList<string>(SAVED_KEY));
    window.addEventListener(SAVED_EVT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SAVED_EVT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  // Saved in this browser and, when signed in to a FindIt account, on the server too.
  const toggle = (id: string) => {
    const cur = readList<string>(SAVED_KEY);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    writeList(SAVED_KEY, next, SAVED_EVT);
    pushSaved(next);
  };
  return [saved, toggle];
}

function resolvePage(pathname: string): AppPage {
  if (pathname === ROUTES.search) return 'search';
  if (pathname === ROUTES.deals) return 'deals';
  if (pathname === ROUTES.alerts) return 'alerts';
  if (pathname === ROUTES.account) return 'account';
  if (pathname === ROUTES.login) return 'login';
  if (pathname === ROUTES.about) return 'about';
  if (pathname === ROUTES.howItWorks) return 'how-it-works';
  if (pathname === ROUTES.disclosure) return 'disclosure';
  if (pathname === ROUTES.privacy) return 'privacy';
  if (pathname.startsWith('/product/')) return 'product';
  return 'home';
}

export default function App() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const requested = `${location.pathname}${location.search}${location.hash}`;
    return (
      <Routes>
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route
          path="*"
          element={
            <Navigate
              to={ROUTES.login}
              replace
              state={{ from: location.pathname !== ROUTES.login ? requested : ROUTES.home }}
            />
          }
        />
      </Routes>
    );
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const page = resolvePage(location.pathname);
  const savedOnly = page === 'search' && searchParams.get('saved') === '1';
  const urlQ = page === 'search' ? searchParams.get('q') || '' : '';

  const [query, setQuery] = useState(() => (page === 'search' && !savedOnly ? urlQ || 'electronics' : ''));
  const [nonce, setNonce] = useState(0);
  const search = useSearch(query, nonce);
  const now = useNow();

  useEffect(() => {
    if (page === 'search' && !savedOnly) {
      const nextQ = urlQ || 'electronics';
      if (nextQ !== query) setQuery(nextQ);
    }
  }, [page, savedOnly, urlQ, query]);

  const [filters, setFilters] = useState<FiltersState>(() => emptyFilters());
  const [sort, setSort] = useState<SortId>('match');
  const [view, setView] = useState<ViewMode>('grid');
  const [mobileFilters, setMobileFilters] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [historyFor, setHistoryFor] = useState<Product | null>(null);
  const [saved, toggleSaved] = useSaved();
  const deals = useDeals();

  const lastList = useRef<string>(ROUTES.home);
  useEffect(() => {
    if (page !== 'product') {
      lastList.current = page === 'home' ? ROUTES.home : `${location.pathname}${location.search}`;
    }
  }, [page, location.pathname, location.search]);

  const openDetail = useCallback(
    (p: Product) => {
      navigate(productPath(p.id));
    },
    [navigate],
  );

  const goHome = useCallback(() => {
    navigate(ROUTES.home);
  }, [navigate]);

  const closeDetail = useCallback(() => {
    navigate(lastList.current || ROUTES.home);
  }, [navigate]);

  const catalog = useMemo(() => {
    const map = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]));
    recallProducts().forEach((p) => map.set(p.id, p));
    deals.items.forEach((p) => map.set(p.id, p));
    search.items.forEach((p) => map.set(p.id, p));
    return map;
  }, [search.items, deals.items]);

  const items = useMemo(
    () => (savedOnly ? saved.map((id) => catalog.get(id)).filter((p): p is Product => Boolean(p)) : search.items),
    [savedOnly, saved, catalog, search.items],
  );
  const category = savedOnly ? 'mixed' : search.category;
  const bounds = useMemo(() => priceBounds(items), [items]);
  const facets = useMemo(() => buildFacets(items, category), [items, category]);

  useEffect(() => {
    setFilters(emptyFilters(bounds));
  }, [bounds[0], bounds[1], savedOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const [preset, setPreset] = useState<FilterPreset | null>(null);
  useEffect(() => {
    if (!preset || savedOnly || search.status !== 'done' || search.query !== query) return;
    const base = emptyFilters(bounds);
    const [lo, hi] = preset.price || base.price;
    setFilters({
      ...base,
      ...(preset.price && { price: [Math.max(lo, bounds[0]), Math.min(hi, bounds[1])] as [number, number] }),
      ...(preset.specs && { specs: preset.specs }),
      ...(preset.tags && { tags: preset.tags }),
      ...(preset.stores && { stores: preset.stores }),
    });
    setPreset(null);
  }, [preset, search.status, search.query, query, bounds[0], bounds[1], savedOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSearch = useCallback(
    (q: string, filterPreset: FilterPreset | null = null) => {
      setQuery(q);
      setPreset(filterPreset ? { ...filterPreset } : null);
      setCompare([]);
      navigate(searchPath(q));
    },
    [navigate],
  );

  const showSaved = useCallback(() => {
    navigate(searchPath('', true));
  }, [navigate]);

  const results = useMemo(() => applyFilters(items, filters, sort), [items, filters, sort]);
  const clearAll = useCallback(() => setFilters(emptyFilters(bounds)), [bounds]);

  const toggleCompare = useCallback(
    (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 4 ? c : [...c, id])),
    [],
  );
  const compared = useMemo(
    () => compare.map((id) => catalog.get(id)).filter((p): p is Product => Boolean(p)),
    [compare, catalog],
  );

  const activeCategory = savedOnly
    ? null
    : CATEGORIES.find((c) => c.query === query.trim().toLowerCase())?.id ??
    (search.category !== 'mixed' ? search.category : null);

  const cardProps = useCallback(
    (p: Product): CardActionProps => ({
      compared: compare.includes(p.id),
      compareFull: compare.length >= 4,
      onCompare: toggleCompare,
      onHistory: setHistoryFor,
      onOpen: openDetail,
      saved: saved.includes(p.id),
      onSave: toggleSaved,
    }),
    [compare, toggleCompare, openDetail, saved, toggleSaved],
  );

  const productMatch = location.pathname.match(/^\/product\/(.+)$/);
  const detail = productMatch ? catalog.get(decodeURIComponent(productMatch[1])) : undefined;
  const { alerts } = useAlerts();
  const reachedAlerts = alerts.filter((a) => isReached(a, catalog.get(a.id))).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        query={page === 'search' && !savedOnly ? query : ''}
        onSearch={onSearch}
        onHome={goHome}
        status={page === 'search' ? search.status : 'done'}
        scanned={search.scanned}
        stores={search.stores}
        failed={search.failed}
        activeCategory={detail ? detail.category : page === 'search' ? activeCategory : null}
        wishlistCount={saved.length}
        alertCount={alerts.length}
        alertsReached={reachedAlerts}
        page={page}
        onShowSaved={() => (savedOnly && page === 'search' ? navigate(searchPath(query || 'electronics')) : showSaved())}
        savedActive={savedOnly && page === 'search'}
      />

      <Routes>
        <Route
          path={ROUTES.home}
          element={
            <HomePage
              deals={deals}
              now={now}
              cardProps={cardProps}
              onOpen={openDetail}
              onHistory={setHistoryFor}
              onSearch={onSearch}
            />
          }
        />
        <Route
          path={ROUTES.search}
          element={
            <SearchPage
              query={query}
              savedOnly={savedOnly}
              search={search}
              now={now}
              items={items}
              results={results}
              bounds={bounds}
              facets={facets}
              filters={filters}
              setFilters={setFilters}
              sort={sort}
              setSort={setSort}
              view={view}
              setView={setView}
              mobileFilters={mobileFilters}
              setMobileFilters={setMobileFilters}
              comparedCount={compared.length}
              onRefresh={() => setNonce((n) => n + 1)}
              onClearAll={clearAll}
              onSearch={onSearch}
              onOpen={openDetail}
              onHistory={setHistoryFor}
              cardProps={cardProps}
            />
          }
        />
        <Route
          path={ROUTES.product}
          element={
            <ProductPage
              catalog={catalog}
              searchItems={search.items}
              savedIds={saved}
              onSave={toggleSaved}
              onBack={closeDetail}
              onSearch={onSearch}
              onHistory={setHistoryFor}
              cardProps={cardProps}
            />
          }
        />
        <Route path={ROUTES.deals} element={<DealsPage deals={deals} now={now} cardProps={cardProps} />} />
        <Route path={ROUTES.alerts} element={<AlertsPage catalog={catalog} onOpen={openDetail} onHistory={setHistoryFor} />} />
        <Route
          path={ROUTES.account}
          element={<AccountPage saved={saved} catalog={catalog} onShowSaved={showSaved} onSearch={onSearch} />}
        />
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.about} element={<AboutPage />} />
        <Route path={ROUTES.howItWorks} element={<HowItWorksPage />} />
        <Route path={ROUTES.disclosure} element={<DisclosurePage />} />
        <Route path={ROUTES.privacy} element={<PrivacyPage />} />
        <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
      </Routes>

      <Footer onStore={(id) => onSearch('electronics', { stores: [id] })} />

      <CompareDrawer products={compared} onRemove={toggleCompare} onClear={() => setCompare([])} />
      {historyFor && <PriceHistoryModal product={historyFor} onClose={() => setHistoryFor(null)} />}
    </div>
  );
}

export { STORES };
