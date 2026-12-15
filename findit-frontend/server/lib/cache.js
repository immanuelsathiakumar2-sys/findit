/** Tiny in-memory TTL cache. Amazon's Associates terms cap how long product data may be cached (24 h). */
export class TTLCache {
  constructor(ttlMs, max = 500) {
    this.ttl = ttlMs;
    this.max = max;
    this.map = new Map();
  }
  get(key) {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.exp < Date.now()) { this.map.delete(key); return undefined; }
    return hit.value;
  }
  set(key, value) {
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, { value, exp: Date.now() + this.ttl });
    return value;
  }
}

/** Runs calls one at a time, at most one per `gapMs` (Amazon Creators API starts at 1 request/second). */
export function throttle(gapMs) {
  let chain = Promise.resolve();
  let last = 0;
  return (fn) => {
    const run = chain.then(async () => {
      const wait = last + gapMs - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      return fn();
    });
    chain = run.catch(() => {});
    return run;
  };
}

export async function fetchJson(url, init = {}, { timeoutMs = 8000, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text.slice(0, 300) }; }
  if (!res.ok) {
    const err = new Error(`${res.status} ${res.statusText || ''}`.trim());
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}
