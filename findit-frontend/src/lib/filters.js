import { FACETS_BY_CATEGORY } from '../data/products';

export const TAGS = [
  { id: 'best-value', label: 'Best Value' },
  { id: 'highest-rated', label: 'Highest Rated' },
  { id: 'price-drop', label: 'Price Drop' },
  { id: 'verified', label: 'Verified Reviews Only' },
];

export const SORTS = [
  { id: 'match', label: 'Best Match' },
  { id: 'rating', label: 'Highest Customer Rating' },
  { id: 'price', label: 'Lowest Price' },
  { id: 'reviews', label: 'Most Reviewed' },
];

export const RATING_OPTIONS = [4.5, 4, 3];
export const REVIEW_THRESHOLDS = [0, 1000, 5000, 10000];

export function priceBounds(items) {
  if (!items.length) return [0, 0];
  const prices = items.map((p) => p.bestPrice);
  const step = 1000;
  return [Math.floor(Math.min(...prices) / step) * step, Math.ceil(Math.max(...prices) / step) * step];
}

export function emptyFilters(bounds = [0, 0]) {
  return { price: bounds, rating: 0, minReviews: 0, stores: [], tags: [], specs: {} };
}

/** Facet values present in the current result set (so the sidebar adapts to the query). */
export function buildFacets(items, category) {
  const keys = FACETS_BY_CATEGORY[category] || FACETS_BY_CATEGORY.mixed;
  return keys.map((key) => {
    const counts = {};
    items.forEach((p) => {
      const v = p.specs[key];
      if (v) counts[v] = (counts[v] || 0) + 1;
    });
    const values = Object.entries(counts)
      .sort((a, b) => numericAware(a[0], b[0]))
      .map(([value, count]) => ({ value, count }));
    return { key, values };
  }).filter((f) => f.values.length > 1);
}

function numericAware(a, b) {
  const na = parseFloat(a), nb = parseFloat(b);
  if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
  return a.localeCompare(b);
}

/** When the user limits stores, the "winning" offer is recomputed among those stores. */
export function withVisibleOffers(p, stores) {
  if (!stores.length) return p;
  const offers = p.offers.filter((o) => stores.includes(o.store));
  if (!offers.length) return null;
  const best = offers[0];
  return { ...p, offers, bestPrice: best.price, bestStore: best.store, mrp: best.mrp, discountPct: Math.round((1 - best.price / best.mrp) * 100) };
}

export function applyFilters(items, f, sort) {
  const out = items
    .map((p) => withVisibleOffers(p, f.stores))
    .filter(Boolean)
    .filter((p) => p.bestPrice >= f.price[0] && p.bestPrice <= f.price[1])
    .filter((p) => p.rating >= f.rating)
    .filter((p) => p.reviewCount >= f.minReviews)
    .filter((p) => f.tags.every((t) => p.tags.includes(t)))
    .filter((p) => Object.entries(f.specs).every(([k, vals]) => !vals.length || vals.includes(p.specs[k])));

  const by = {
    match: (a, b) => b.match - a.match,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    price: (a, b) => a.bestPrice - b.bestPrice,
    reviews: (a, b) => b.reviewCount - a.reviewCount,
  }[sort];
  return out.sort(by);
}

export function activeChips(f, bounds, storesById) {
  const chips = [];
  if (f.price[0] > bounds[0] || f.price[1] < bounds[1]) chips.push({ key: 'price', label: null, kind: 'price' });
  if (f.rating) chips.push({ key: 'rating', label: `${f.rating}★ & up` });
  if (f.minReviews) chips.push({ key: 'minReviews', label: `${f.minReviews.toLocaleString()}+ reviews` });
  f.stores.forEach((s) => chips.push({ key: `store:${s}`, label: storesById[s].name }));
  f.tags.forEach((t) => chips.push({ key: `tag:${t}`, label: TAGS.find((x) => x.id === t).label }));
  Object.entries(f.specs).forEach(([k, vals]) => vals.forEach((v) => chips.push({ key: `spec:${k}:${v}`, label: `${k}: ${v}` })));
  return chips;
}

export function removeChip(f, key, bounds) {
  if (key === 'price') return { ...f, price: bounds };
  if (key === 'rating') return { ...f, rating: 0 };
  if (key === 'minReviews') return { ...f, minReviews: 0 };
  const [type, a, ...rest] = key.split(':');
  if (type === 'store') return { ...f, stores: f.stores.filter((s) => s !== a) };
  if (type === 'tag') return { ...f, tags: f.tags.filter((t) => t !== a) };
  if (type === 'spec') {
    const v = rest.join(':');
    return { ...f, specs: { ...f.specs, [a]: f.specs[a].filter((x) => x !== v) } };
  }
  return f;
}

export const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
