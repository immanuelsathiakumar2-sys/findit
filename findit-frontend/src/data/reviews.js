/**
 * Review data for the demo.
 *
 * IMPORTANT: the review texts here are SAMPLE reviews generated from each product's AI pros/cons.
 * They are not real customer reviews and the UI labels them as samples. Copying real reviews from
 * store pages is not allowed by their terms; in production, load ratings and review text from a
 * licensed source (a store's partner/affiliate API where it provides reviews, or a review-syndication
 * provider) and return the same shape as `buildReviews` below.
 *
 * Shape:
 * {
 *   isSample: true,
 *   distribution: { 5: n, 4: n, 3: n, 2: n, 1: n },     // counts across all stores
 *   byStore: [{ store, rating, count }],                 // each store's own rating
 *   items: [{ id, store, rating, title, body, date, verified, helpful }],
 * }
 */

function rng(seed) {
  let s = 7;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const USES = {
  laptop: ['college and coding', 'office work', 'work from home', 'gaming after work', 'photo editing', 'travel'],
  phone: ['everyday use', 'photography', 'social media and calls', 'gaming', 'travel'],
  audio: ['my daily commute', 'work calls', 'the gym', 'long flights', 'music at home'],
};

const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);

function distribution(rating, total, r) {
  // spread the total so the weighted mean is close to `rating`
  const skew = Math.max(0, Math.min(1, (rating - 3) / 2)); // 0 at 3★, 1 at 5★
  const w = [0.04 + 0.08 * (1 - skew), 0.05 + 0.08 * (1 - skew), 0.1 + 0.12 * (1 - skew), 0.25, 0.3 + 0.45 * skew].map((x) => x * (0.9 + r() * 0.2));
  const sum = w.reduce((a, b) => a + b, 0);
  const counts = w.map((x) => Math.round((x / sum) * total));
  return { 1: counts[0], 2: counts[1], 3: counts[2], 4: counts[3], 5: counts[4] };
}

export function buildReviews(p, offers) {
  const r = rng(p.id);
  const uses = USES[p.kind] || USES.laptop;
  const pros = p.sentiment.pros, cons = p.sentiment.cons;

  // each store gets a share of the reviews and a rating near the aggregate
  let left = p.reviewCount;
  const byStore = offers.map((o, i) => {
    const share = i === offers.length - 1 ? left : Math.round(p.reviewCount * (i === 0 ? 0.5 : 0.3) * (0.8 + r() * 0.4));
    left -= share;
    const rating = Math.max(1, Math.min(5, +(p.rating + (r() - 0.5) * 0.4).toFixed(1)));
    return { store: o.store, rating, count: Math.max(12, share) };
  });

  const items = [];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const positive = i < Math.round(n * p.sentiment.positive / 100) || i === 0;
    const store = byStore[i % byStore.length].store;
    const use = uses[Math.floor(r() * uses.length)];
    const pro = pros[(i + Math.floor(i / pros.length)) % pros.length];
    const con = cons[i % cons.length];
    const rating = positive ? (r() > 0.35 ? 5 : 4) : (r() > 0.5 ? 3 : 2);
    const d = new Date();
    d.setDate(d.getDate() - Math.floor(3 + r() * 120));
    const T_POS = [(x) => x, (x) => `Great ${lc(x)}`, (x) => `Loving the ${lc(x)}`, (x) => `${x}, as promised`, (x) => `Really impressed: ${lc(x)}`];
    const T_NEG = [(x) => x, (x) => `Watch out: ${lc(x)}`, (x) => `Good, but ${lc(x)}`];
    const B_POS = [
      () => `Using it for ${use}. ${pro} is the standout for me${r() > 0.5 ? `, and ${lc(pros[(i + 1) % pros.length])} is a nice bonus` : ''}. ${r() > 0.5 ? `Only gripe: ${lc(con)}.` : 'Worth the price at this deal.'}`,
      () => `Upgraded from an older model and the difference is clear. ${pro} makes ${use} so much easier. Got it at the lowest price FindIt showed.`,
      () => `${r() > 0.5 ? 'Two months in' : 'A few weeks in'} and no regrets. ${pro}. ${lc(con).charAt(0).toUpperCase() + lc(con).slice(1)} is the only thing I would change.`,
    ];
    const title = positive ? T_POS[i % T_POS.length](pro) : T_NEG[i % T_NEG.length](con);
    items.push({
      id: `${p.id}-r${i}`,
      store,
      rating,
      title,
      body: positive
        ? B_POS[Math.floor(r() * B_POS.length)]()
        : `Bought it for ${use}. ${con}, which bothered me more than I expected. ${pro} is good though, so it depends on what you need.`,
      date: d.toISOString().slice(0, 10),
      verified: r() > 0.15,
      helpful: Math.floor(r() * (positive ? 240 : 90)),
    });
  }

  return { isSample: true, distribution: distribution(p.rating, p.reviewCount, r), byStore, items };
}
