/**
 * FindIt API server. No dependencies, Node 20+.
 *
 *   node --env-file=.env server/index.js      (or: npm run server)
 *
 * GET /api/health          which stores are configured
 * GET /api/search?q=...    NDJSON stream: one line per store as it answers, then the merged results
 * GET /api/deals           JSON: electronics deals (laptops, phones, audio) below MRP, biggest cut first
 *
 * In production it also serves the built frontend from ../dist.
 */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize as normPath, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TTLCache } from './lib/cache.js';
import { mergeListings, resultCategory } from './lib/merge.js';
import { classify } from './lib/specs.js';
import * as flipkart from './stores/flipkart.js';
import * as amazon from './stores/amazon.js';
import * as fixtures from './stores/fixtures.js';

const ADAPTERS = [flipkart, amazon];

/** What the home page's deal sections are built from: one store search per category. */
export const DEAL_SECTIONS = [
  { id: 'laptops', label: 'Laptops', query: 'laptop' },
  { id: 'smartphones', label: 'Smartphones', query: 'smartphone' },
  { id: 'audio', label: 'Audio', query: 'headphones' },
];
const MIN_DISCOUNT = 5; // % below MRP to count as a deal
const here = dirname(fileURLToPath(import.meta.url));
const DIST = join(here, '..', 'dist');

export function activeStores(env) {
  if (env.FINDIT_FIXTURES === '1') return ADAPTERS.map((a) => fixtures.adapterFor(a.id));
  return ADAPTERS.filter((a) => a.isConfigured(env));
}

export function createServer(env = process.env, { fetchImpl } = {}) {
  // Results are kept for at most an hour (Amazon allows up to 24 h; prices should stay fresh)
  const cache = new TTLCache(Number(env.CACHE_TTL_MS || 60 * 60 * 1000));
  const allowOrigin = env.CORS_ORIGIN || '';

  /** Searches every store for q (cached), reporting each store as it answers. */
  async function runSearch(q, stores, onStore = () => {}) {
    const key = `${stores.map((s) => s.id).join(',')}|${q.toLowerCase()}`;
    const cached = cache.get(key);
    if (cached) { cached.report.forEach(onStore); return { ...cached.done, cached: true }; }
    const category = classify(q);
    const report = [];
    const results = await Promise.all(stores.map(async (s) => {
      try {
        const listings = await s.search(q, env, { fetchImpl, category });
        const line = { type: 'store', store: s.id, ok: true, count: listings.length };
        report.push(line); onStore(line);
        return listings;
      } catch (err) {
        console.error(`[${s.id}] search failed:`, err.status || '', err.message);
        const line = { type: 'store', store: s.id, ok: false, count: 0, error: err.status === 401 || err.status === 403 ? 'auth' : 'unavailable' };
        report.push(line); onStore(line);
        return [];
      }
    }));
    const items = mergeListings(results.flat(), { query: q });
    const done = { type: 'done', query: q, category: resultCategory(items, q), items, updatedAt: Date.now(), report };
    if (report.some((r) => r.ok)) cache.set(key, { report, done });
    return done;
  }

  async function handleSearch(req, res, url) {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
    const stores = activeStores(env);
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' });
    const send = (obj) => res.write(`${JSON.stringify(obj)}\n`);
    if (!q) { send({ type: 'done', query: q, category: 'mixed', items: [], stores: [] }); return res.end(); }
    if (!stores.length) {
      send({ type: 'error', code: 'no-stores', message: 'No store API keys are configured on the server.' });
      return res.end();
    }
    send({ type: 'start', query: q, stores: stores.map((s) => s.id) });
    const { report, ...done } = await runSearch(q, stores, send);
    send(done);
    res.end();
  }

  /**
   * Electronics deals for the home page: runs the category searches (sharing the search cache, so
   * the stores are asked at most once an hour per category), keeps products selling at least
   * MIN_DISCOUNT % below MRP and sorts them biggest discount first.
   */
  let dealsInFlight = null;
  async function buildDeals(stores) {
    const sections = [];
    const failed = new Set();
    let updatedAt = 0;
    for (const sec of DEAL_SECTIONS) { // one category at a time: Amazon allows ~1 request/s
      const done = await runSearch(sec.query, stores);
      done.report.filter((r) => !r.ok).forEach((r) => failed.add(r.store));
      updatedAt = Math.max(updatedAt, done.updatedAt || 0);
      const items = done.items
        .filter((p) => p.category === sec.id && p.offers.some((o) => o.inStock) && p.discountPct >= MIN_DISCOUNT)
        .sort((a, b) => b.discountPct - a.discountPct || (b.mrp - b.bestPrice) - (a.mrp - a.bestPrice));
      sections.push({ id: sec.id, label: sec.label, query: sec.query, items });
    }
    return { ok: true, stores: stores.map((s) => s.id), failed: [...failed], updatedAt: updatedAt || Date.now(), sections };
  }

  async function handleDeals(req, res) {
    const stores = activeStores(env);
    res.setHeader('Cache-Control', 'no-store');
    if (!stores.length) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, code: 'no-stores', message: 'No store API keys are configured on the server.' }));
    }
    // many visitors opening the home page at once share one build
    dealsInFlight ||= buildDeals(stores).finally(() => { dealsInFlight = null; });
    const body = await dealsInFlight;
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  }

  async function serveStatic(res, pathname) {
    const file = normPath(join(DIST, pathname === '/' ? 'index.html' : pathname));
    if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      try { // SPA fallback
        const data = await readFile(join(DIST, 'index.html'));
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(data);
      } catch { res.writeHead(404); res.end('Not found'); }
    }
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (allowOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowOrigin);
      res.setHeader('Vary', 'Origin');
    }
    try {
      if (url.pathname === '/api/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ ok: true, stores: activeStores(env).map((s) => s.id), fixtures: env.FINDIT_FIXTURES === '1' }));
      }
      if (url.pathname === '/api/search' && req.method === 'GET') return await handleSearch(req, res, url);
      if (url.pathname === '/api/deals' && req.method === 'GET') return await handleDeals(req, res);
      if (url.pathname.startsWith('/api/')) { res.writeHead(404); return res.end(); }
      return await serveStatic(res, url.pathname);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 8787);
  createServer().listen(port, () => {
    const stores = activeStores(process.env).map((s) => s.id);
    console.log(`FindIt API on http://localhost:${port}  stores: ${stores.join(', ') || 'none configured'}${process.env.FINDIT_FIXTURES === '1' ? ' (sample fixtures)' : ''}`);
  });
}
