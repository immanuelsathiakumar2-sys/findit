/**
 * Live data from the FindIt backend (../findit-backend, Spring Boot), which calls the stores' official APIs.
 * Turn it on with VITE_LIVE_DATA=1 at build time. VITE_API_BASE points at the server when it
 * isn't on the same origin (e.g. https://api.findit.example); leave empty in dev (Vite proxies /api).
 */
export const LIVE = import.meta.env.VITE_LIVE_DATA === '1';
const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

/** Streams /api/search as NDJSON; calls onEvent for each line. Resolves when the stream ends. */
export async function streamSearch(query, onEvent, signal) {
  const res = await fetch(`${BASE}/api/search?q=${encodeURIComponent(query)}`, { signal, headers: { Accept: 'application/x-ndjson' } });
  if (!res.ok || !res.body) throw new Error(`Search failed (${res.status})`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) onEvent(JSON.parse(line));
    }
  }
  if (buf.trim()) onEvent(JSON.parse(buf));
}

/* Live products seen recently, so saved items and #p-<id> links still open after a reload.
   Kept for 24 h at most (Amazon's limit for storing product data). */
const SEEN_KEY = 'findit:seen';
const DAY = 24 * 60 * 60 * 1000;

export function rememberProducts(items) {
  try {
    const now = Date.now();
    const prev = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]').filter((e) => now - e.t < DAY);
    const ids = new Set(items.map((p) => p.id));
    const next = [...items.map((p) => ({ t: now, p })), ...prev.filter((e) => !ids.has(e.p.id))].slice(0, 120);
    localStorage.setItem(SEEN_KEY, JSON.stringify(next));
  } catch { /* storage full or blocked */ }
}

export function recallProducts() {
  try {
    const now = Date.now();
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]').filter((e) => now - e.t < DAY).map((e) => e.p);
  } catch { return []; }
}

/** Electronics deals from /api/deals (JSON). Throws with .code = 'no-stores' when the server has no store keys. */
export async function fetchDeals(signal) {
  const res = await fetch(`${BASE}/api/deals`, { signal, headers: { Accept: 'application/json' } });
  let body = null;
  try { body = await res.json(); } catch { /* not JSON: proxy error page etc. */ }
  if (!res.ok || !body?.ok) {
    const err = new Error(body?.message || `Deals failed (${res.status})`);
    err.code = body?.code || 'unavailable';
    throw err;
  }
  return body;
}
