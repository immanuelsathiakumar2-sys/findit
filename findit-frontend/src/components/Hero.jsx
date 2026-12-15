import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChartLine, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { STORES } from '../data/stores';
import { money, cx } from '../lib/format';
import { ProductImage } from './ui';

const INTERVAL = 5000; // ms per slide

/** Pick up to 5 distinct "deal" slides from the current results. */
export function buildDeals(results) {
  if (results.length < 2) return [];
  const used = new Set();
  const take = (label, sorted, note) => {
    const p = sorted.find((x) => !used.has(x.id));
    if (!p) return null;
    used.add(p.id);
    return { label, product: p, note: note(p) };
  };
  const by = (fn) => [...results].sort(fn);
  const rated = results.some((p) => p.sentiment && p.rating > 0);
  if (!rated) {
    // live store data: no ratings, so deals come from prices only
    const pct = (p) => (p.mrp > p.bestPrice ? 1 - p.bestPrice / p.mrp : 0);
    return [
      take('Biggest discount.', by((a, b) => pct(b) - pct(a)), (p) => (p.discountPct > 0 ? `${p.discountPct}% below MRP right now` : 'Live store price')),
      take('Biggest price cut.', by((a, b) => (b.mrp - b.bestPrice) - (a.mrp - a.bestPrice)), (p) => `${money(p.mrp - p.bestPrice)} below MRP right now`),
      take('Lowest price.', by((a, b) => a.bestPrice - b.bestPrice), () => 'Cheapest in these results'),
      take('Compared across stores.', by((a, b) => b.offers.length - a.offers.length || pct(b) - pct(a)), (p) => `Checked on ${p.offers.length} store${p.offers.length > 1 ? 's' : ''}`),
    ].filter(Boolean);
  }
  return [
    take('AI pick. Best value.', by((a, b) => b.sentiment.positive / b.bestPrice - a.sentiment.positive / a.bestPrice), (p) => p.sentiment.verdict),
    take('Biggest price drop.', by((a, b) => (b.mrp - b.bestPrice) - (a.mrp - a.bestPrice)), (p) => `${money(p.mrp - p.bestPrice)} below MRP right now`),
    take('Top rated.', by((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount), (p) => `${p.rating.toFixed(1)} stars from ${p.reviewCount.toLocaleString()} reviews`),
    take('Lowest price.', by((a, b) => a.bestPrice - b.bestPrice), (p) => p.sentiment.verdict),
    take('Most reviewed.', by((a, b) => b.reviewCount - a.reviewCount), (p) => `${p.sentiment.positive}% of ${p.reviewCount.toLocaleString()} reviewers are positive`),
  ].filter(Boolean);
}

function Slide({ deal, onOpen, onHistory, active }) {
  const { product: p, label, note } = deal;
  // store titles are long ("Lenovo LOQ Intel Core i7 13th Gen - (16 GB/...)"): keep the model name only
  const name = p.title.split(/\s+\(|\s+-\s+|,|\|/)[0].split(' ').slice(0, 6).join(' ').replace(/^(Apple|Samsung|Google|Sony|Lenovo|ASUS|Acer|HP|Dell|MSI|Microsoft|JBL|boAt|Redmi)\s+/, '');
  const words = name.split(' ');
  const bold = words.pop();
  const tab = active ? 0 : -1; // keep off-screen slides out of the tab order
  return (
    <div className="w-full shrink-0 snap-start" role="group" aria-roledescription="slide" aria-label={label} aria-hidden={!active}>
      <div className="mx-auto grid max-w-[1240px] items-center gap-6 px-4 pb-6 pt-10 sm:grid-cols-[1.15fr_1fr] sm:py-14 lg:px-6">
        <div className="relative z-10 text-center sm:text-left">
          <p className="text-lg font-semibold text-white/50 sm:text-xl">{label}</p>
          <h2 className="mt-3 text-[40px] font-light leading-[1.02] tracking-tight sm:text-[56px] lg:text-[72px]">
            {words.join(' ')} <b className="font-semibold">{bold}</b>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base text-white/55 sm:mx-0">
            <b className="font-semibold text-white">{money(p.bestPrice)}</b> on {STORES[p.bestStore].name}
            {p.mrp > p.bestPrice && <span className="text-white/35 line-through"> {money(p.mrp)}</span>}. {note}.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 sm:justify-start">
            <a tabIndex={tab} href={p.offers[0].url} target="_blank" rel="noopener noreferrer sponsored" className="btn-hero">View Deal<ArrowUpRight size={16} /></a>
            <button tabIndex={tab} onClick={() => onOpen(p)} className="btn rounded-md px-5 py-3.5 text-white/70 hover:text-white">Details</button>
            <button tabIndex={tab} onClick={() => onHistory(p)} className="btn rounded-md px-3 py-3.5 text-white/70 hover:text-white" aria-label="Price history"><ChartLine size={18} /></button>
          </div>
        </div>
        <div className="relative h-52 sm:h-72 lg:h-80">
          <div className="absolute inset-0 rounded-full bg-accent/20 blur-3xl" />
          {p.images?.length ? (
            <div className={cx('relative mx-auto h-full max-w-[460px] overflow-hidden rounded-xl shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/10 transition duration-700', active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0')}>
              <ProductImage product={p} className="h-full w-full" />
              {p.images[0].note && <span className="absolute bottom-2 left-2 rounded bg-black/55 px-2 py-0.5 text-[10px] text-white/80 backdrop-blur">Representative photo</span>}
            </div>
          ) : (
            <ProductImage product={p} className={cx('relative h-full w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)] transition duration-700', active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0')} />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Dark hero carousel of the best deals in the current results.
 * Auto-advances every 5 s; pauses on hover, keyboard focus, touch, when the tab is hidden,
 * when the user presses pause, and never auto-plays under prefers-reduced-motion.
 * Built on a native horizontal scroller with scroll-snap, so swipe works on phones.
 */
export default function Hero({ deals, onOpen, onHistory }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  });
  const [hidden, setHidden] = useState(false);
  const n = deals.length;
  const running = n > 1 && !paused && !hovered && !hidden;

  const go = useCallback((i) => {
    const el = track.current;
    if (!el) return;
    const next = (i + n) % n;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    setIndex(next);
  }, [n]);

  // reset to the first slide when the deals change (new search)
  const key = deals.map((d) => d.product.id).join();
  useEffect(() => { setIndex(0); track.current?.scrollTo({ left: 0 }); }, [key]);

  // keep index in sync with manual swipes
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let t;
    const onScroll = () => { clearTimeout(t); t = setTimeout(() => setIndex(Math.round(el.scrollLeft / el.clientWidth)), 80); };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); clearTimeout(t); };
  }, []);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [running, index, go]);

  if (!n) return null;

  return (
    <section
      className="relative overflow-hidden bg-navy text-white"
      aria-roledescription="carousel" aria-label="Top deals"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)} onBlurCapture={() => setHovered(false)}
      onTouchStart={() => setHovered(true)} onTouchEnd={() => setTimeout(() => setHovered(false), 4000)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(index + 1); if (e.key === 'ArrowLeft') go(index - 1); }}
    >
      <div ref={track} className="flex snap-x snap-mandatory overflow-x-auto no-scrollbar" aria-live={running ? 'off' : 'polite'}>
        {deals.map((d, i) => <Slide key={d.product.id} deal={d} active={i === index} onOpen={onOpen} onHistory={onHistory} />)}
      </div>

      {n > 1 && (
        <>
          <button onClick={() => go(index - 1)} aria-label="Previous deal"
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white hover:text-black md:flex xl:left-6">
            <ChevronLeft size={20} />
          </button>
          <button onClick={() => go(index + 1)} aria-label="Next deal"
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white hover:text-black md:flex xl:right-6">
            <ChevronRight size={20} />
          </button>
          <div className="mx-auto flex max-w-[1240px] items-center justify-center gap-3 px-4 pb-6 sm:justify-start sm:pb-8 lg:px-6">
            <div className="flex items-center gap-1.5">
              {deals.map((d, i) => (
                <button key={d.product.id} onClick={() => go(i)} aria-label={`Deal ${i + 1}: ${d.label}`} aria-current={i === index}
                  className={cx('relative h-1.5 overflow-hidden rounded-full transition-all duration-300', i === index ? 'w-10 bg-white/25' : 'w-1.5 bg-white/30 hover:bg-white/60')}>
                  {i === index && (
                    <span key={`${index}-${running}`} className="absolute inset-y-0 left-0 rounded-full bg-white"
                      style={running ? { animation: `deal-progress ${INTERVAL}ms linear forwards` } : { width: '100%' }} />
                  )}
                </button>
              ))}
            </div>
            <button onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play deals' : 'Pause deals'} title={paused ? 'Play' : 'Pause'}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/50 transition hover:text-white">
              {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            </button>
            <span className="text-xs tabular-nums text-white/40">{index + 1} / {n}</span>
          </div>
        </>
      )}
    </section>
  );
}
