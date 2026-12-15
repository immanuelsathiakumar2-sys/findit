import { fetchJson } from '../lib/cache.js';

/**
 * Flipkart Affiliate API adapter.
 * Docs: https://affiliate.flipkart.com/api-docs/af_prod_ref.html
 * Needs FLIPKART_AFFILIATE_ID (your tracking id) and FLIPKART_AFFILIATE_TOKEN.
 * Product URLs come back already tagged with your affiliate id.
 */
export const id = 'flipkart';
const BASE = 'https://affiliate-api.flipkart.net/affiliate/1.0/search.json';

export function isConfigured(env) {
  return Boolean(env.FLIPKART_AFFILIATE_ID && env.FLIPKART_AFFILIATE_TOKEN);
}

export async function search(query, env, { fetchImpl } = {}) {
  const url = `${BASE}?query=${encodeURIComponent(query)}&resultCount=10`;
  const body = await fetchJson(url, {
    headers: { 'Fk-Affiliate-Id': env.FLIPKART_AFFILIATE_ID, 'Fk-Affiliate-Token': env.FLIPKART_AFFILIATE_TOKEN, Accept: 'application/json' },
  }, { fetchImpl });
  const list = body.productInfoList || body.products || [];
  return list.map(normalize).filter(Boolean);
}

const https = (u) => (typeof u === 'string' ? u.replace(/^http:\/\//, 'https://') : null);
const amount = (x) => (x && typeof x.amount === 'number' ? x.amount : x && x.amount ? Number(x.amount) : null);

/** Biggest image first; Flipkart keys images by size ("200x200", "400x400", "800x800", "unknown" = original). */
function pickImages(imageUrls = {}) {
  const order = ['800x800', 'unknown', '400x400', '200x200'];
  const best = order.map((k) => imageUrls[k]).find(Boolean) || Object.values(imageUrls)[0];
  return best ? [https(best)] : [];
}

export function normalize(entry) {
  const b = entry && (entry.productBaseInfoV1 || entry.productBaseInfo?.productAttributes);
  if (!b || !b.title) return null;
  const special = amount(b.flipkartSpecialPrice);
  const selling = amount(b.flipkartSellingPrice);
  const price = special || selling;
  if (!price) return null;
  const mrp = Math.max(amount(b.maximumRetailPrice) || price, price);
  const keySpecs = entry.categorySpecificInfoV1?.keySpecs || [];
  return {
    store: id,
    storeItemId: b.productId,
    title: b.title.trim(),
    brand: b.productBrand || null,
    categoryHint: b.categoryPath || '',
    images: pickImages(b.imageUrls),
    price,
    mrp,
    url: https(b.productUrl),
    inStock: b.inStock !== false,
    specTexts: [b.title, ...keySpecs, b.productDescription],
  };
}
