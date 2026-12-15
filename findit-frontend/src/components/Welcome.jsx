import { useEffect, useState } from 'react';
import { ArrowRight, Cpu, Headphones, Laptop, Search, Smartphone, TrendingUp } from 'lucide-react';
import { LogoMark } from './Logo';
import { StoreBadge } from './ui';
import { STORES } from '../data/stores';

const WORDS = ['laptops.', 'smartphones.', 'headphones.', 'everything.'];
const EXAMPLES = ['gaming laptop under 80000', 'iphone 16', 'noise cancelling headphones', 'laptop 16gb ram', 'samsung galaxy s24 ultra'];
const TRENDING = ['gaming laptop', 'macbook air m3', 'iphone 16', 'earbuds'];
const CATS = [
  { id: 'laptops', label: 'Laptops', query: 'laptop', Icon: Laptop },
  { id: 'smartphones', label: 'Smartphones', query: 'smartphone', Icon: Smartphone },
  { id: 'audio', label: 'Audio', query: 'headphones', Icon: Headphones },
  { id: 'electronics', label: 'All electronics', query: 'electronics', Icon: Cpu },
];

const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Cycles through `list` every `ms`; stays on the first item under reduced motion. */
function useCycle(list, ms) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), ms);
    return () => clearInterval(t);
  }, [list.length, ms]);
  return i;
}

/** Types the example searches into the placeholder, one letter at a time. */
function useTypedPlaceholder() {
  const [text, setText] = useState(`Try “${EXAMPLES[0]}”`);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    let ex = 0, pos = 0, dir = 1, t;
    const tick = () => {
      const word = EXAMPLES[ex];
      pos += dir;
      setText(`Try “${word.slice(0, pos)}”`);
      if (dir > 0 && pos === word.length) { dir = -1; t = setTimeout(tick, 1600); return; }
      if (dir < 0 && pos === 0) { dir = 1; ex = (ex + 1) % EXAMPLES.length; }
      t = setTimeout(tick, dir > 0 ? 70 : 30);
    };
    t = setTimeout(tick, 1800);
    return () => clearTimeout(t);
  }, []);
  return text;
}

/**
 * Welcome section at the top of the home page: the logo draws itself, the headline cycles
 * through categories, the search box types example searches, then categories rise in.
 * All motion is off under prefers-reduced-motion.
 */
export default function Welcome({ onSearch, sections = [], stores = [] }) {
  const [q, setQ] = useState('');
  const word = useCycle(WORDS, 2200);
  const placeholder = useTypedPlaceholder();
  const counts = Object.fromEntries(sections.map((s) => [s.id, s]));
  const submit = (v) => { const s = v.trim(); if (s) onSearch(s); };

  return (
    <section className="welcome relative isolate overflow-hidden bg-navy text-white" aria-labelledby="welcome-h">
      {/* slow ambient glow + drifting device icons */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="welcome-glow absolute left-1/2 top-[38%] h-[520px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 blur-[110px]" />
        <Laptop className="welcome-float absolute left-[7%] top-[22%] hidden text-white/[0.07] md:block" size={120} strokeWidth={1} style={{ animationDelay: '0s' }} />
        <Smartphone className="welcome-float absolute right-[9%] top-[16%] hidden text-white/[0.07] md:block" size={96} strokeWidth={1} style={{ animationDelay: '-3s' }} />
        <Headphones className="welcome-float absolute bottom-[14%] right-[16%] hidden text-white/[0.06] lg:block" size={110} strokeWidth={1} style={{ animationDelay: '-6s' }} />
        <Cpu className="welcome-float absolute bottom-[20%] left-[14%] hidden text-white/[0.05] lg:block" size={80} strokeWidth={1} style={{ animationDelay: '-9s' }} />
      </div>

      <div className="mx-auto flex max-w-[1240px] flex-col items-center px-4 pb-14 pt-14 text-center sm:pb-20 sm:pt-20 lg:px-6">
        <div className="welcome-in welcome-mark" style={{ '--d': '0ms' }}><LogoMark size={64} onDark /></div>

        <p className="welcome-in mt-6 text-sm font-medium uppercase tracking-[0.25em] text-white/50" style={{ '--d': '250ms' }}>Welcome to FindIt</p>

        <h1 id="welcome-h" className="welcome-in mt-4 text-[40px] font-light leading-[1.05] tracking-tight sm:text-[64px] lg:text-[80px]" style={{ '--d': '400ms' }}>
          The best price on
          <span className="relative block h-[1.1em] overflow-hidden">
            {WORDS.map((w, i) => (
              <b key={w} aria-hidden={i !== word} className={`welcome-word absolute inset-x-0 font-semibold ${i === word ? 'is-on' : i === (word + WORDS.length - 1) % WORDS.length ? 'is-off' : ''}`}>{w}</b>
            ))}
          </span>
        </h1>

        <p className="welcome-in mt-5 max-w-xl text-base text-white/60 sm:text-lg" style={{ '--d': '550ms' }}>
          Search once and we compare every store for you, with price history and alerts, so you never overpay.
        </p>

        <form role="search" onSubmit={(e) => { e.preventDefault(); submit(q); }}
          className="welcome-in mt-9 flex w-full max-w-2xl items-center gap-2 rounded-lg bg-white p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]" style={{ '--d': '700ms' }}>
          <Search size={20} className="ml-3 shrink-0 text-black/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="Search products across stores"
            className="h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-black placeholder:text-black/40 focus:outline-none" />
          <button type="submit" className="btn shrink-0 rounded-md bg-black px-5 py-3.5 text-white hover:bg-black/80 sm:px-7">
            <span className="hidden sm:inline">Search</span><ArrowRight size={18} className="sm:hidden" />
          </button>
        </form>

        <div className="welcome-in mt-4 flex flex-wrap items-center justify-center gap-2 text-sm" style={{ '--d': '850ms' }}>
          <span className="flex items-center gap-1 text-white/40"><TrendingUp size={14} />Trending</span>
          {TRENDING.map((t) => (
            <button key={t} onClick={() => onSearch(t)} className="rounded-pill border border-white/15 px-3 py-1 text-white/70 transition hover:border-white hover:text-white">{t}</button>
          ))}
        </div>

        <div className="mt-12 grid w-full max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
          {CATS.map(({ id, label, query, Icon }, i) => {
            const s = counts[id];
            const top = s?.items[0];
            return (
              <button key={id} onClick={() => onSearch(query)} style={{ '--d': `${1000 + i * 120}ms` }}
                className="welcome-in group flex flex-col items-center rounded-lg border border-white/10 bg-white/[0.04] px-4 py-5 backdrop-blur transition hover:-translate-y-1 hover:border-white/40 hover:bg-white/10">
                <Icon size={30} strokeWidth={1.3} className="transition group-hover:scale-110" />
                <span className="mt-3 text-base font-medium">{label}</span>
                <span className="mt-0.5 text-xs text-white/45">
                  {s ? (s.items.length ? <>{s.items.length} deals{top && <> · up to {top.discountPct}% off</>}</> : 'Browse') : 'Search every store'}
                </span>
              </button>
            );
          })}
        </div>

        {stores.length > 0 && (
          <div className="welcome-in mt-10 flex flex-wrap items-center justify-center gap-2 text-xs text-white/40" style={{ '--d': '1500ms' }}>
            Comparing {stores.map((s) => STORES[s] && <span key={s} className="flex items-center gap-1.5 text-white/60"><StoreBadge id={s} size="sm" />{STORES[s].name}</span>)}
          </div>
        )}
      </div>
    </section>
  );
}
