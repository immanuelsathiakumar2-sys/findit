import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as flipkart from '../stores/flipkart.js';
import * as amazon from '../stores/amazon.js';
import { mergeListings } from '../lib/merge.js';
import { extractSpecs } from '../lib/specs.js';
import { createServer } from '../index.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const FK_ENTRY = {
  productBaseInfoV1: {
    productId: 'COMTEST123', title: 'ASUS Vivobook 16 Intel Core i5 13th Gen - (16 GB/512 GB SSD/Windows 11 Home) X1605VA', productBrand: 'ASUS',
    imageUrls: { '200x200': 'http://img.example/200.jpg', '800x800': 'http://img.example/800.jpg' },
    maximumRetailPrice: { amount: 76990 }, flipkartSellingPrice: { amount: 57990 }, flipkartSpecialPrice: { amount: 55990 },
    productUrl: 'http://dl.flipkart.com/dl/x?affid=me', inStock: true, categoryPath: 'Computers>Laptops',
  },
  categorySpecificInfoV1: { keySpecs: ['Intel Core i5 Processor (13th Gen)', '16 GB DDR4 RAM', '512 GB SSD', '40.64 cm (16 inch) Display'] },
};
const AMZ_ITEM = {
  asin: 'B0TEST0001', detailPageURL: 'https://www.amazon.in/dp/B0TEST0001?tag=me-21&linkCode=osi',
  images: { primary: { large: { url: 'https://m.media-amazon.com/images/I/a.jpg' } }, variants: [{ large: { url: 'https://m.media-amazon.com/images/I/b.jpg' } }] },
  itemInfo: { title: { displayValue: 'ASUS Vivobook 16, Intel Core i5-1335U, 16GB, 512GB SSD, 16" FHD+, Windows 11 (X1605VA)' }, byLineInfo: { brand: { displayValue: 'ASUS' } }, features: { displayValues: ['1.88 kg'] } },
  offersV2: { listings: [
    { isBuyBoxWinner: false, price: { money: { amount: 59990 } } },
    { isBuyBoxWinner: true, availability: { type: 'IN_STOCK' }, price: { money: { amount: 56490 }, savingBasis: { money: { amount: 76990 } } } },
  ] },
};

test('flipkart: normalizes a product, prefers special price and largest https image', () => {
  const l = flipkart.normalize(FK_ENTRY);
  assert.equal(l.price, 55990);
  assert.equal(l.mrp, 76990);
  assert.deepEqual(l.images, ['https://img.example/800.jpg']);
  assert.equal(l.url, 'https://dl.flipkart.com/dl/x?affid=me');
  assert.equal(flipkart.normalize({ productBaseInfoV1: { title: 'x' } }), null, 'no price -> skipped');
});

test('flipkart: sends affiliate headers', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init }; return json({ productInfoList: [FK_ENTRY] }); };
  const out = await flipkart.search('asus vivobook', { FLIPKART_AFFILIATE_ID: 'me', FLIPKART_AFFILIATE_TOKEN: 'tok' }, { fetchImpl });
  assert.equal(out.length, 1);
  assert.match(seen.url, /search\.json\?query=asus%20vivobook&resultCount=10$/);
  assert.equal(seen.init.headers['Fk-Affiliate-Id'], 'me');
  assert.equal(seen.init.headers['Fk-Affiliate-Token'], 'tok');
});

test('amazon: gets a token once, then searches with bearer + marketplace', async () => {
  amazon._resetToken();
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (url.includes('/auth/o2/token')) return json({ access_token: 'AT', expires_in: 3600, token_type: 'bearer' });
    return json({ searchResult: { items: [AMZ_ITEM] } });
  };
  const env = { AMAZON_CREDENTIAL_ID: 'id', AMAZON_CREDENTIAL_SECRET: 's', AMAZON_PARTNER_TAG: 'me-21' };
  const a = await amazon.search('vivobook', env, { fetchImpl, category: 'laptops' });
  await amazon.search('vivobook 2', env, { fetchImpl });
  assert.equal(calls.filter((c) => c.url.includes('token')).length, 1, 'token cached');
  assert.equal(calls[0].url, 'https://api.amazon.co.uk/auth/o2/token');
  assert.equal(JSON.parse(calls[0].init.body).scope, 'creatorsapi::default');
  const s = calls[1];
  assert.equal(s.url, 'https://creatorsapi.amazon/catalog/v1/searchItems');
  assert.equal(s.init.headers.Authorization, 'Bearer AT');
  assert.equal(s.init.headers['x-marketplace'], 'amazon.in');
  const body = JSON.parse(s.init.body);
  assert.equal(body.partnerTag, 'me-21');
  assert.equal(body.searchIndex, 'Computers');
  assert.equal(a[0].price, 56490, 'buy box price');
  assert.equal(a[0].mrp, 76990);
  assert.equal(a[0].images.length, 2);
});

test('amazon: "no results" error becomes an empty list', async () => {
  amazon._resetToken();
  const fetchImpl = async (url) => (url.includes('token') ? json({ access_token: 'AT', expires_in: 3600 })
    : json({ errors: [{ code: 'ResourceNotFoundException' }] }, 404));
  const out = await amazon.search('zzzz', { AMAZON_CREDENTIAL_ID: 'i', AMAZON_CREDENTIAL_SECRET: 's', AMAZON_PARTNER_TAG: 't' }, { fetchImpl });
  assert.deepEqual(out, []);
});

test('merge: the same model on both stores becomes one product with two offers', () => {
  const items = mergeListings([flipkart.normalize(FK_ENTRY), amazon.normalize(AMZ_ITEM)], { query: 'asus vivobook' });
  assert.equal(items.length, 1);
  const p = items[0];
  assert.deepEqual(p.offers.map((o) => o.store), ['flipkart', 'amazon']);
  assert.equal(p.bestPrice, 55990);
  assert.equal(p.discountPct, 27);
  assert.equal(p.id, 'flipkart-comtest123');
  assert.equal(p.category, 'laptops');
  assert.equal(p.specs.RAM, '16 GB');
  assert.equal(p.images.length, 3);
  assert.equal(p.sentiment, null);
  assert.deepEqual(p.priceHistory, []);
});

test('merge: different memory sizes stay separate products', () => {
  const other = { ...amazon.normalize(AMZ_ITEM), title: 'ASUS Vivobook 16, Intel Core i5-1335U, 8GB, 512GB SSD (X1605VA)' };
  assert.equal(mergeListings([flipkart.normalize(FK_ENTRY), other]).length, 2);
});

test('specs: phones', () => {
  const s = extractSpecs(['Samsung Galaxy S24 Ultra 5G (12 GB RAM, 256 GB Storage)', '17.27 cm (6.8 inch) Display', 'Snapdragon 8 Gen 3 Processor'], 'smartphones');
  assert.equal(s.Chipset, 'Snapdragon 8 Gen 3');
  assert.equal(s.Display, '6.8"');
  assert.equal(s.RAM, '12 GB');
});

async function readStream(port, q) {
  const res = await fetch(`http://127.0.0.1:${port}/api/search?q=${encodeURIComponent(q)}`);
  return (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
}

test('server: streams store progress, then merged results; one failing store does not break search', async () => {
  amazon._resetToken();
  const fetchImpl = async (url) => {
    if (url.includes('flipkart')) return json({ productInfoList: [FK_ENTRY] });
    return json({ message: 'denied' }, 403); // Amazon keys not approved yet
  };
  const env = { FLIPKART_AFFILIATE_ID: 'me', FLIPKART_AFFILIATE_TOKEN: 't', AMAZON_CREDENTIAL_ID: 'i', AMAZON_CREDENTIAL_SECRET: 's', AMAZON_PARTNER_TAG: 'x' };
  const srv = createServer(env, { fetchImpl }).listen(0);
  try {
    const { port } = srv.address();
    const lines = await readStream(port, 'asus vivobook');
    assert.equal(lines[0].type, 'start');
    assert.deepEqual(lines[0].stores, ['flipkart', 'amazon']);
    const stores = lines.filter((l) => l.type === 'store');
    assert.deepEqual(stores.find((s) => s.store === 'amazon'), { type: 'store', store: 'amazon', ok: false, count: 0, error: 'auth' });
    const done = lines.at(-1);
    assert.equal(done.type, 'done');
    assert.equal(done.items.length, 1);
    assert.equal(done.category, 'laptops');
    const health = await (await fetch(`http://127.0.0.1:${port}/api/health`)).json();
    assert.deepEqual(health.stores, ['flipkart', 'amazon']);
  } finally { srv.close(); }
});

test('server: says so when no keys are configured', async () => {
  const srv = createServer({}).listen(0);
  try {
    const lines = await readStream(srv.address().port, 'laptop');
    assert.equal(lines[0].type, 'error');
    assert.equal(lines[0].code, 'no-stores');
  } finally { srv.close(); }
});

test('server: fixture mode merges sample Flipkart + Amazon data', async () => {
  const srv = createServer({ FINDIT_FIXTURES: '1' }).listen(0);
  try {
    const done = (await readStream(srv.address().port, 'laptop')).at(-1);
    assert.equal(done.items.length, 4);
    assert.ok(done.items.some((p) => p.offers.length === 2));
  } finally { srv.close(); }
});

test('server: /api/deals returns discounted electronics per category, biggest cut first', async () => {
  const srv = createServer({ FINDIT_FIXTURES: '1' }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/deals`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.deepEqual(body.sections.map((s) => s.id), ['laptops', 'smartphones', 'audio']);
    for (const sec of body.sections) {
      assert.ok(sec.items.length > 0, `${sec.id} has deals`);
      assert.ok(sec.items.every((p) => p.category === sec.id && p.discountPct >= 5));
      const pcts = sec.items.map((p) => p.discountPct);
      assert.deepEqual(pcts, [...pcts].sort((a, b) => b - a));
    }
    assert.ok(body.updatedAt > 0);
  } finally { srv.close(); }
});

test('server: /api/deals says so when no keys are configured', async () => {
  const srv = createServer({}).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/deals`);
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'no-stores');
  } finally { srv.close(); }
});
