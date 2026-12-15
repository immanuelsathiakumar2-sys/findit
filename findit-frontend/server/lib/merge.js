import { classify, extractSpecs } from './specs.js';

/**
 * Turns store listings into FindIt products: listings that look like the same model are merged
 * into one product with an offer per store. Output matches the shape the frontend renders
 * (see src/data/products.js), with honest gaps: no rating, reviews, sentiment or price history,
 * because the store APIs don't provide them.
 */

const NOISE = new Set(['with', 'and', 'the', 'for', 'new', 'latest', 'edition', 'laptop', 'notebook', 'thin', 'light', 'windows', 'win', 'home', 'office', 'ms', 'mso', '2021', '2024', 'os', 'inch', 'cm', 'display', 'black', 'silver', 'grey', 'gray', 'blue', 'white', 'gold', 'green', 'pink', 'midnight', 'starlight', 'space', 'graphite', 'titanium', 'natural', 'colour', 'color', 'gb', 'tb', 'ram', 'ssd', 'rom', 'storage', 'memory', 'gen', 'th', 'processor', 'intel', 'amd', 'core', 'backlit', 'keyboard', 'fhd', 'hd', 'ips']);

export function tokens(title) {
  return new Set(
    title.toLowerCase()
      .replace(/\(.*?\)/g, (m) => ` ${m.slice(1, -1)} `)
      .replace(/(\d+)\s*(gb|tb)/g, '$1$2')
      .split(/[^a-z0-9.+]+/)
      .filter((t) => t.length > 1 && !NOISE.has(t)),
  );
}

function similarity(a, b) {
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / Math.min(a.size, b.size || 1);
}

/** Two listings are the same model when brand agrees, memory/storage numbers agree and most title words overlap. */
function sameModel(x, y) {
  if (x.store === y.store) return false;
  const bx = (x.brand || '').toLowerCase(), by = (y.brand || '').toLowerCase();
  if (bx && by && bx !== by) return false;
  const sizes = (t) => [...t].filter((w) => /^\d+(gb|tb)$/.test(w)).sort().join(',');
  if (sizes(x.tok) && sizes(y.tok) && sizes(x.tok) !== sizes(y.tok)) return false;
  return similarity(x.tok, y.tok) >= 0.6;
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const PALETTE = [['#D9DDE3', '#7A8594'], ['#C9D6E3', '#6E8BA8'], ['#E4DED6', '#8C8172'], ['#DADDE8', '#5E6680']];

export function mergeListings(listings, { query = '', category: forced } = {}) {
  const groups = [];
  for (const l of listings) {
    const item = { ...l, tok: tokens(l.title) };
    const g = groups.find((grp) => grp.every((m) => m.store !== item.store) && grp.some((m) => sameModel(m, item)));
    if (g) g.push(item); else groups.push([item]);
  }

  const qTok = tokens(query);
  return groups.map((group, i) => {
    const offers = group
      .map((l) => ({ store: l.store, price: l.price, mrp: l.mrp, url: l.url, inStock: l.inStock, delivery: null, storeItemId: l.storeItemId, title: l.title }))
      .sort((a, b) => (b.inStock - a.inStock) || a.price - b.price);
    const best = offers[0];
    const lead = group.find((l) => l.store === best.store);
    const category = forced || classify(`${lead.categoryHint} ${lead.title}`) || classify(query) || 'mixed';
    const specs = extractSpecs(group.flatMap((l) => l.specTexts), category);
    const brand = group.map((l) => l.brand).find(Boolean) || lead.title.split(' ')[0];
    specs.Brand = brand;
    const specSummary = Object.entries(specs).filter(([k]) => k !== 'Brand' && k !== 'Weight').slice(0, 4).map(([, v]) => v).join(' · ');
    const images = group.flatMap((l) => l.images.map((src) => ({ src, alt: l.title, store: l.store })));
    const overlap = qTok.size ? similarity(qTok, lead.tok) : 1;
    // stable id: keyed on the Flipkart listing when there is one, so saved items survive price changes
    const anchor = ['flipkart', 'amazon'].map((s) => group.find((l) => l.store === s)).find(Boolean) || lead;
    return {
      id: `${anchor.store}-${slug(anchor.storeItemId || anchor.title)}`,
      live: true,
      title: lead.title,
      brand,
      category,
      kind: { laptops: 'laptop', smartphones: 'phone', audio: 'audio' }[category] || 'laptop',
      color: PALETTE[i % PALETTE.length],
      specs,
      specSummary,
      images,
      image: images[0]?.src || null,
      offers,
      bestPrice: best.price,
      bestStore: best.store,
      mrp: best.mrp,
      discountPct: best.mrp > best.price ? Math.round((1 - best.price / best.mrp) * 100) : 0,
      // relevance: store rank order + query overlap + a bonus for being sold in more stores
      match: Math.round(100 * (0.6 * overlap + 0.25 * (1 - i / Math.max(groups.length, 1)) + 0.15 * Math.min(offers.length - 1, 2) / 2)),
      tags: offers.length > 1 ? ['multi-store'] : [],
      rating: 0,
      reviewCount: 0,
      sentiment: null,
      reviews: null,
      priceHistory: [],
    };
  });
}

/** Category of the whole result set, for the sidebar facets. */
export function resultCategory(products, query) {
  const cats = new Set(products.map((p) => p.category));
  if (cats.size === 1) return [...cats][0];
  return classify(query) || 'mixed';
}
