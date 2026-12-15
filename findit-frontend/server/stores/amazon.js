import { fetchJson, throttle } from '../lib/cache.js';

/**
 * Amazon Creators API adapter (successor of PA-API 5).
 * Docs: https://affiliate-program.amazon.in/creatorsapi/docs/en-us/introduction
 * Needs AMAZON_CREDENTIAL_ID, AMAZON_CREDENTIAL_SECRET, AMAZON_CREDENTIAL_VERSION (3.2 for India),
 * AMAZON_PARTNER_TAG (yourtag-21) and optionally AMAZON_MARKETPLACE (default amazon.in).
 * Access opens only after your Associates account has 10 qualifying sales in 30 days.
 * The API does not return customer review text.
 */
export const id = 'amazon';
const API = 'https://creatorsapi.amazon/catalog/v1/searchItems';
const TOKEN_ENDPOINTS = {
  '3.1': 'https://api.amazon.com/auth/o2/token',
  '3.2': 'https://api.amazon.co.uk/auth/o2/token',
  '3.3': 'https://api.amazon.co.jp/auth/o2/token',
  '2.1': 'https://creatorsapi.auth.us-east-1.amazoncognito.com/oauth2/token',
  '2.2': 'https://creatorsapi.auth.eu-south-2.amazoncognito.com/oauth2/token',
  '2.3': 'https://creatorsapi.auth.us-west-2.amazoncognito.com/oauth2/token',
};
const RESOURCES = [
  'images.primary.large', 'images.variants.large',
  'itemInfo.title', 'itemInfo.byLineInfo', 'itemInfo.features', 'itemInfo.classifications',
  'offersV2.listings.price', 'offersV2.listings.availability', 'offersV2.listings.isBuyBoxWinner',
];

const queue = throttle(1100); // 1 request/second allowance
let token = null; // { value, exp }

export function isConfigured(env) {
  return Boolean(env.AMAZON_CREDENTIAL_ID && env.AMAZON_CREDENTIAL_SECRET && env.AMAZON_PARTNER_TAG);
}

export function _resetToken() { token = null; }

async function getToken(env, fetchImpl) {
  if (token && token.exp > Date.now() + 30_000) return token.value;
  const version = env.AMAZON_CREDENTIAL_VERSION || '3.2';
  const endpoint = TOKEN_ENDPOINTS[version];
  if (!endpoint) throw new Error(`Unknown AMAZON_CREDENTIAL_VERSION ${version}`);
  const legacy = version.startsWith('2.');
  const body = legacy
    ? new URLSearchParams({ grant_type: 'client_credentials', client_id: env.AMAZON_CREDENTIAL_ID, client_secret: env.AMAZON_CREDENTIAL_SECRET, scope: 'creatorsapi/default' }).toString()
    : JSON.stringify({ grant_type: 'client_credentials', client_id: env.AMAZON_CREDENTIAL_ID, client_secret: env.AMAZON_CREDENTIAL_SECRET, scope: 'creatorsapi::default' });
  const res = await fetchJson(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': legacy ? 'application/x-www-form-urlencoded' : 'application/json' },
    body,
  }, { fetchImpl });
  const value = legacy ? `Bearer ${res.access_token}, Version ${version}` : `Bearer ${res.access_token}`;
  token = { value, exp: Date.now() + (res.expires_in || 3600) * 1000 };
  return value;
}

const SEARCH_INDEX = { laptops: 'Computers', smartphones: 'Electronics', audio: 'Electronics' };

export async function search(query, env, { fetchImpl, category } = {}) {
  const marketplace = env.AMAZON_MARKETPLACE || 'amazon.in';
  const auth = await getToken(env, fetchImpl);
  const body = await queue(() => fetchJson(API, {
    method: 'POST',
    headers: { Authorization: auth, 'Content-Type': 'application/json', 'x-marketplace': marketplace },
    body: JSON.stringify({
      keywords: query,
      searchIndex: SEARCH_INDEX[category] || 'All',
      itemCount: 10,
      partnerTag: env.AMAZON_PARTNER_TAG,
      marketplace,
      resources: RESOURCES,
    }),
  }, { fetchImpl }).catch((err) => {
    // A search with no matches comes back as an error; treat it as empty
    if (err.status === 404 || /ResourceNotFound|NoResults/i.test(JSON.stringify(err.body || ''))) return { searchResult: { items: [] } };
    if (err.status === 401) token = null;
    throw err;
  }));
  return (body.searchResult?.items || []).map(normalize).filter(Boolean);
}

export function normalize(item) {
  const info = item.itemInfo || {};
  const title = info.title?.displayValue;
  const listings = item.offersV2?.listings || [];
  const listing = listings.find((l) => l.isBuyBoxWinner) || listings[0];
  const money = listing?.price?.money;
  if (!title || !money?.amount) return null;
  const price = Number(money.amount);
  const basis = Number(listing.price.savingBasis?.money?.amount) || null;
  const imgs = [item.images?.primary?.large?.url, ...(item.images?.variants || []).map((v) => v.large?.url)].filter(Boolean);
  return {
    store: id,
    storeItemId: item.asin,
    title: title.trim(),
    brand: info.byLineInfo?.brand?.displayValue || info.byLineInfo?.manufacturer?.displayValue || null,
    categoryHint: [info.classifications?.productGroup?.displayValue, info.classifications?.binding?.displayValue].filter(Boolean).join(' '),
    images: [...new Set(imgs)].slice(0, 6),
    price,
    mrp: Math.max(basis || price, price),
    url: item.detailPageURL, // already carries your partner tag
    inStock: !listing.availability?.type || /IN_STOCK|AVAILABLE/i.test(listing.availability.type),
    specTexts: [title, ...(info.features?.displayValues || [])],
  };
}
