import { Link } from 'react-router-dom';
import { STORE_LIST } from '../data/stores';
import { routePath } from '../lib/route';
import Logo from './Logo';
import { AFFILIATE_ON } from '../config';
import { useTheme } from '../hooks/useTheme';
import type { StoreId } from '../types';

interface FooterLinkItem {
  label: string;
  store?: StoreId;
  to?: string;
}

const COLS: Array<[string, FooterLinkItem[]]> = [
  ['Stores we compare', STORE_LIST.map((s) => ({ label: s.name, store: s.id }))],
  [
    'Help',
    [
      { label: 'How prices are tracked', to: routePath('how-it-works', 'prices') },
      { label: 'How AI verdicts work', to: routePath('how-it-works', 'verdicts') },
      { label: 'Price alerts', to: routePath('alerts') },
      { label: 'Affiliate disclosure', to: routePath('disclosure') },
      { label: 'Privacy policy', to: routePath('privacy') },
    ],
  ],
  [
    'FindIt',
    [
      { label: 'About', to: routePath('about') },
      { label: "Today's deals", to: routePath('deals') },
      { label: 'Your FindIt', to: routePath('account') },
      { label: 'Sign in', to: routePath('login') },
    ],
  ],
];

export default function Footer({ onStore }: { onStore: (id: StoreId) => void }) {
  const { resolved } = useTheme();
  const isDark = resolved === 'dark';

  return (
    <footer className="mt-auto border-t border-border bg-surface text-ink dark:bg-navy dark:text-white">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.9fr] lg:px-6 lg:py-16">
        <div className="text-center sm:text-left">
          <Logo
            size={36}
            onDark={isDark}
            wordClass={isDark ? 'text-white' : 'text-ink'}
            className="justify-center sm:justify-start"
          />
          <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-ink-muted dark:text-white/55 sm:mx-0">
            One search, every store. Compare live prices and AI review summaries side by side, with 90-day history and drop alerts.
          </p>
        </div>
        {COLS.map(([title, links]) => (
          <div key={title} className="text-center sm:text-left">
            <p className="text-sm font-semibold tracking-wide text-ink dark:text-white/90">{title}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted dark:text-white/55">
              {links.map((l) => (
                <li key={l.label}>
                  {l.store ? (
                    <button onClick={() => onStore(l.store!)} className="transition hover:text-ink dark:hover:text-white">
                      {l.label}
                    </button>
                  ) : (
                    <Link to={l.to!} className="transition hover:text-ink dark:hover:text-white">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-4 py-5 text-center text-xs text-ink-subtle dark:border-white/10 dark:text-white/45">
        © {new Date().getFullYear()} FindIt. Prices and availability come from the stores and may change.
        {AFFILIATE_ON && (
          <>
            {' '}
            FindIt may earn a commission from purchases made through store links.{' '}
            <Link to={routePath('disclosure')} className="underline hover:text-ink dark:hover:text-white">
              Learn more
            </Link>
          </>
        )}
      </div>
    </footer>
  );
}
