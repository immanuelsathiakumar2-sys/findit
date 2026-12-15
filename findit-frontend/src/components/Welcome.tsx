import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, Cpu, Headphones, Laptop, Search, Smartphone, TrendingUp, type LucideIcon } from 'lucide-react';
import { LogoMark } from './Logo';
import { StoreBadge } from './ui';
import { STORES } from '../data/stores';
import { useTheme } from '../hooks/useTheme';
import type { CategoryId, DealSection, StoreId } from '../types';

const WORDS = ['laptops.', 'smartphones.', 'headphones.', 'everything.'];
const EXAMPLES = [
  'gaming laptop under 80000',
  'iphone 16',
  'noise cancelling headphones',
  'laptop 16gb ram',
  'samsung galaxy s24 ultra',
];
const TRENDING = ['gaming laptop', 'macbook air m3', 'iphone 16', 'earbuds'];
const CATS: ReadonlyArray<{ id: CategoryId; label: string; query: string; Icon: LucideIcon; glow: string }> = [
  { id: 'laptops', label: 'Laptops', query: 'laptop', Icon: Laptop, glow: 'from-[#8CA4C4]/25' },
  { id: 'smartphones', label: 'Smartphones', query: 'smartphone', Icon: Smartphone, glow: 'from-[#F5B041]/25' },
  { id: 'audio', label: 'Audio', query: 'headphones', Icon: Headphones, glow: 'from-[#8CA4C4]/25' },
  { id: 'electronics', label: 'All electronics', query: 'electronics', Icon: Cpu, glow: 'from-[#F5B041]/25' },
];

const reducedMotion = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

function useCycle(list: readonly string[], ms: number): number {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), ms);
    return () => clearInterval(t);
  }, [list.length, ms]);
  return i;
}

function useTypedPlaceholder(): string {
  const [text, setText] = useState(`Try “${EXAMPLES[0]}”`);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    let ex = 0;
    let pos = 0;
    let dir = 1;
    let t: number | undefined;
    const tick = () => {
      const word = EXAMPLES[ex];
      pos += dir;
      setText(`Try “${word.slice(0, pos)}”`);
      if (dir > 0 && pos === word.length) {
        dir = -1;
        t = window.setTimeout(tick, 1600);
        return;
      }
      if (dir < 0 && pos === 0) {
        dir = 1;
        ex = (ex + 1) % EXAMPLES.length;
      }
      t = window.setTimeout(tick, dir > 0 ? 70 : 30);
    };
    t = window.setTimeout(tick, 1800);
    return () => window.clearTimeout(t);
  }, []);
  return text;
}

type DelayStyle = CSSProperties & { '--d'?: string };

interface WelcomeProps {
  onSearch: (query: string) => void;
  sections?: DealSection[];
  stores?: StoreId[];
}

export default function Welcome({ onSearch, sections = [], stores = [] }: WelcomeProps) {
  const [q, setQ] = useState('');
  const word = useCycle(WORDS, 2200);
  const placeholder = useTypedPlaceholder();
  const { resolved } = useTheme();
  const counts = Object.fromEntries(sections.map((s) => [s.id, s]));
  const submit = (v: string) => {
    const s = v.trim();
    if (s) onSearch(s);
  };

  return (
    <section
      className="welcome relative isolate overflow-hidden border-b border-border bg-navy text-ink dark:border-white/[0.06] dark:text-white"
      aria-labelledby="welcome-h"
    >
      {/* Ambient glow + floating device silhouettes */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="welcome-glow absolute left-1/2 top-[34%] h-[500px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,176,65,0.18)_0%,rgba(110,133,163,0.14)_48%,transparent_72%)] blur-[100px]" />
        <Laptop
          className="welcome-float absolute left-[7%] top-[20%] hidden text-ink/[0.04] dark:text-white/[0.05] md:block"
          size={116}
          strokeWidth={1}
          style={{ animationDelay: '0s' }}
        />
        <Smartphone
          className="welcome-float absolute right-[9%] top-[16%] hidden text-ink/[0.04] dark:text-white/[0.05] md:block"
          size={92}
          strokeWidth={1}
          style={{ animationDelay: '-3s' }}
        />
        <Headphones
          className="welcome-float absolute bottom-[14%] right-[16%] hidden text-ink/[0.03] dark:text-white/[0.04] lg:block"
          size={104}
          strokeWidth={1}
          style={{ animationDelay: '-6s' }}
        />
        <Cpu
          className="welcome-float absolute bottom-[20%] left-[14%] hidden text-ink/[0.03] dark:text-white/[0.04] lg:block"
          size={76}
          strokeWidth={1}
          style={{ animationDelay: '-9s' }}
        />
      </div>

      <div className="mx-auto flex max-w-[1240px] flex-col items-center px-4 pb-12 pt-12 text-center sm:pb-16 sm:pt-16 lg:px-6">
        <div className="welcome-in welcome-mark" style={{ '--d': '0ms' } as DelayStyle}>
          <LogoMark size={56} onDark={resolved === 'dark'} />
        </div>

        <p
          className="welcome-in mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1 text-xs font-medium uppercase tracking-[0.2em] text-ink-muted dark:border-white/10 dark:bg-white/[0.04] dark:text-white/65"
          style={{ '--d': '200ms' } as DelayStyle}
        >
          Live Price & Review Intelligence
        </p>

        <h1
          id="welcome-h"
          className="welcome-in mt-4 text-[38px] font-light leading-[1.05] tracking-tight sm:text-[58px] lg:text-[72px]"
          style={{ '--d': '350ms' } as DelayStyle}
        >
          The best price on
          <span className="relative block h-[1.12em] overflow-hidden">
            {WORDS.map((w, i) => (
              <b
                key={w}
                aria-hidden={i !== word}
                className={`welcome-word absolute inset-x-0 font-semibold text-ink dark:text-white ${
                  i === word ? 'is-on' : i === (word + WORDS.length - 1) % WORDS.length ? 'is-off' : ''
                }`}
              >
                {w}
              </b>
            ))}
          </span>
        </h1>

        <p
          className="welcome-in mt-4 max-w-xl text-sm text-ink-muted dark:text-white/60 sm:text-base"
          style={{ '--d': '500ms' } as DelayStyle}
        >
          Search once and compare every store side by side, with 90-day price history and instant drop alerts.
        </p>

        {/* Glass pill search bar adapting to light & dark */}
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            submit(q);
          }}
          className="welcome-in mt-8 flex w-full max-w-2xl items-center gap-2 rounded-full border border-border bg-surface/95 p-1.5 pl-4 shadow-pop backdrop-blur-md transition focus-within:border-brand/60 dark:border-white/15 dark:bg-[#121318]/90"
          style={{ '--d': '650ms' } as DelayStyle}
        >
          <Search size={18} className="shrink-0 text-ink-subtle dark:text-white/45" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            aria-label="Search products across stores"
            className="h-11 min-w-0 flex-1 bg-transparent px-1 text-sm text-ink placeholder:text-ink-subtle focus:outline-none dark:text-white dark:placeholder:text-white/40 sm:text-base"
          />
          <button type="submit" className="btn-primary shrink-0 px-5 py-2.5 sm:px-7">
            <span className="hidden sm:inline">Search</span>
            <ArrowRight size={17} className="sm:hidden" />
          </button>
        </form>

        <div className="welcome-in mt-4 flex flex-wrap items-center justify-center gap-2 text-xs" style={{ '--d': '800ms' } as DelayStyle}>
          <span className="flex items-center gap-1 text-ink-subtle dark:text-white/45">
            <TrendingUp size={13} className="text-accent" />
            Trending
          </span>
          {TRENDING.map((t) => (
            <button
              key={t}
              onClick={() => onSearch(t)}
              className="rounded-full border border-border bg-surface/80 px-3 py-1 text-ink-muted transition hover:border-ink/30 hover:text-ink dark:border-white/10 dark:bg-white/[0.03] dark:text-white/70 dark:hover:border-white/30 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {t}
            </button>
          ))}
        </div>

        {/* 4 aligned Bento category tiles */}
        <div className="mt-10 grid w-full max-w-4xl grid-cols-2 gap-3.5 sm:grid-cols-4">
          {CATS.map(({ id, label, query, Icon, glow }, i) => {
            const s = counts[id];
            const top = s?.items[0];
            return (
              <button
                key={id}
                onClick={() => onSearch(query)}
                style={{ '--d': `${950 + i * 100}ms` } as DelayStyle}
                className="welcome-in group relative flex flex-col items-start justify-between overflow-hidden rounded-2xl border border-border bg-surface p-4 text-left shadow-card transition hover:-translate-y-1 hover:border-ink/25 dark:border-white/10 dark:bg-[#121318]/95 dark:hover:border-white/25"
              >
                <div
                  aria-hidden
                  className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${glow} to-transparent opacity-70 blur-xl transition group-hover:opacity-100`}
                />
                <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-2 text-ink transition group-hover:scale-105 dark:border-white/10 dark:bg-white/[0.05] dark:text-white">
                  <Icon size={20} strokeWidth={1.6} />
                </span>
                <div className="relative mt-5 w-full">
                  <span className="block text-sm font-medium text-ink dark:text-white">{label}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted dark:text-white/50">
                    {s ? (
                      s.items.length ? (
                        <>
                          {s.items.length} deals{top && <span className="font-medium text-accent"> · {top.discountPct}% off</span>}
                        </>
                      ) : (
                        'Browse'
                      )
                    ) : (
                      'Search every store'
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {stores.length > 0 && (
          <div
            className="welcome-in mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs text-ink-subtle dark:text-white/45"
            style={{ '--d': '1350ms' } as DelayStyle}
          >
            <span>Comparing</span>
            {stores.map(
              (s) =>
                STORES[s] && (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/80 px-2.5 py-1 text-ink-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/70"
                  >
                    <StoreBadge id={s} size="xs" />
                    {STORES[s].name}
                  </span>
                ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}
