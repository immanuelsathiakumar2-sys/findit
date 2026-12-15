import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Clock,
  X,
  TrendingUp,
  Bell,
  Check,
  Sun,
  Moon,
  Monitor,
  Heart,
  User,
  Menu,
  ChevronDown,
  ArrowUpRight,
  LogIn,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import Logo from './Logo';
import { SUGGESTIONS } from '../data/products';
import { STORE_LIST } from '../data/stores';
import { StoreBadge } from './ui';
import CategoryMenu from './CategoryMenu';
import { cx } from '../lib/format';
import { ROUTES, routePath, type AppPage } from '../lib/route';
import type { FilterPreset, ResultCategory, StoreId, ThemeMode } from '../types';

const RECENT_KEY = 'findit:recent';

function useRecent() {
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return (JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as string[]) || [];
    } catch {
      return [];
    }
  });
  const save = (list: string[]) => {
    setRecent(list);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    } catch {
      /* ignore */
    }
  };
  return {
    recent,
    add: (q: string) => save([q, ...recent.filter((r) => r !== q)].slice(0, 5)),
    remove: (q: string) => save(recent.filter((r) => r !== q)),
    clear: () => save([]),
  };
}

interface NavItem {
  label: string;
  page?: Exclude<AppPage, 'home' | 'product' | 'search'>;
  to: string;
}

const NAV: NavItem[] = [
  { label: 'Home', to: ROUTES.home },
  { label: 'Deals', page: 'deals', to: routePath('deals') },
  { label: 'Price alerts', page: 'alerts', to: routePath('alerts') },
  { label: 'About', page: 'about', to: routePath('about') },
];

interface HeaderProps {
  query: string;
  onSearch: (query: string, preset?: FilterPreset | null) => void;
  onHome: () => void;
  status: 'idle' | 'loading' | 'done';
  scanned: StoreId[];
  stores: StoreId[];
  failed?: StoreId[];
  activeCategory: CategoryIdOrResult | null;
  wishlistCount?: number;
  alertCount?: number;
  alertsReached?: number;
  page?: AppPage;
  onShowSaved: () => void;
  savedActive: boolean;
}

type CategoryIdOrResult = ResultCategory | 'electronics';

export default function Header({
  query,
  onSearch,
  onHome,
  status,
  scanned,
  stores: storeIds,
  failed = [],
  activeCategory,
  wishlistCount = 0,
  alertCount = 0,
  alertsReached = 0,
  page = 'home',
  onShowSaved,
  savedActive,
}: HeaderProps) {
  const isActive = (n: NavItem) => (n.page ? page === n.page : page === 'home');
  const scanList = storeIds?.length ? STORE_LIST.filter((s) => storeIds.includes(s.id)) : STORE_LIST;
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const { recent, add, remove, clear } = useRecent();
  const boxRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => setText(query), [query]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
      if (!profileRef.current?.contains(e.target as Node)) setProfileOpen(false);
    };
    const onEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const t = text.trim().toLowerCase();
  const suggestions = useMemo(
    () => (t ? SUGGESTIONS.filter((s) => s.includes(t) && s !== t).slice(0, 6) : SUGGESTIONS.slice(0, 4)),
    [t],
  );
  const showRecent = !t && recent.length > 0;
  const options = [...(showRecent ? recent : []), ...suggestions];

  const submit = (q: string) => {
    const v = q.trim();
    if (!v) return;
    add(v);
    setText(v);
    setOpen(false);
    setHi(-1);
    onSearch(v);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setHi((h) => Math.min(options.length - 1, h + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHi((h) => Math.max(-1, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit(hi >= 0 ? options[hi] : text);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const loading = status === 'loading';
  const [menu, setMenu] = useState(false);
  const { resolved, setMode } = useTheme();
  const { user, signOut } = useAuth();
  const toggleLightDark = () => setMode(resolved === 'dark' ? 'light' : 'dark');
  const initial = user?.name?.trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/95 backdrop-blur-md supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-4 py-3 lg:gap-6 lg:px-6">
        {/* Left: Logo + horizontal nav with notched active underline */}
        <div className="flex items-center gap-6 lg:gap-8">
          <Link to={ROUTES.home} onClick={() => onHome()} className="flex shrink-0 items-center" aria-label="FindIt home">
            <Logo size={32} compact />
          </Link>

          <nav className="hidden items-center gap-7 text-sm lg:flex" aria-label="Main">
            {NAV.map((n) => {
              const active = isActive(n);
              return (
                <Link
                  key={n.label}
                  to={n.to}
                  onClick={n.page ? undefined : () => onHome()}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'relative py-2 transition-colors hover:text-ink',
                    active ? 'font-medium text-ink' : 'text-ink-muted',
                  )}
                >
                  {n.label}
                  {active && <ActiveTabUnderline />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center-right: sleek pill search bar */}
        <div ref={boxRef} className="relative min-w-0 flex-1 md:ml-auto md:max-w-[290px] lg:max-w-[320px]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(hi >= 0 ? options[hi] : text);
            }}
            role="search"
            className="flex h-10 items-center rounded-full border border-border bg-surface-2/75 pl-3.5 pr-1.5 transition focus-within:border-ink/40 focus-within:bg-surface focus-within:ring-2 focus-within:ring-ink/10"
          >
            <Search size={15} className="shrink-0 text-ink-subtle" />
            <input
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setOpen(true);
                setHi(-1);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKey}
              placeholder="Search products…"
              className="h-full w-full min-w-0 bg-transparent px-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
              role="combobox"
              aria-expanded={open}
              aria-controls="search-listbox"
              aria-autocomplete="list"
              aria-label="Search products across stores"
            />
            {text && (
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setOpen(true);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full text-ink-subtle hover:bg-surface-2 hover:text-ink"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </form>

          {open && options.length > 0 && (
            <ul
              id="search-listbox"
              role="listbox"
              className="absolute inset-x-0 top-full z-50 mt-2 animate-fade-in overflow-hidden rounded-xl border border-border bg-surface py-2 shadow-pop"
            >
              {showRecent && (
                <li className="flex items-center justify-between px-4 pb-1 pt-1 text-xs font-medium text-ink-subtle">
                  Recent searches
                  <button
                    onMouseDown={(e) => {
                      e.preventDefault();
                      clear();
                    }}
                    className="text-ink hover:underline"
                  >
                    Clear
                  </button>
                </li>
              )}
              {options.map((o, i) => {
                const isRecent = showRecent && i < recent.length;
                const first = showRecent && i === recent.length;
                return (
                  <li key={`${isRecent ? 'r' : 's'}-${o}`} role="option" aria-selected={hi === i}>
                    {first && <div className="px-4 pb-1 pt-2 text-xs font-medium text-ink-subtle">Trending</div>}
                    <div
                      onMouseDown={(e) => {
                        e.preventDefault();
                        submit(o);
                      }}
                      onMouseEnter={() => setHi(i)}
                      className={cx(
                        'group flex cursor-pointer items-center gap-3 px-4 py-2 text-sm',
                        hi === i ? 'bg-surface-2 text-ink' : 'text-ink-muted',
                      )}
                    >
                      {isRecent ? <Clock size={14} className="text-ink-subtle" /> : <TrendingUp size={14} className="text-ink-subtle" />}
                      <span className="flex-1 truncate">
                        <Highlight text={o} q={t} />
                      </span>
                      {isRecent && (
                        <button
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            remove(o);
                          }}
                          className="text-ink-subtle opacity-0 hover:text-ink group-hover:opacity-100"
                          aria-label={`Remove ${o}`}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Circular icon pills (Theme, Saved, Alerts) + Profile/Account pill with chevron */}
        <div className="hidden items-center gap-2.5 md:flex">
          <CircleIconBtn
            label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleLightDark}
          >
            {resolved === 'dark' ? <Sun size={16} strokeWidth={1.7} /> : <Moon size={16} strokeWidth={1.7} />}
          </CircleIconBtn>

          <CircleIconBtn
            label={`Saved products (${wishlistCount})`}
            onClick={onShowSaved}
            active={savedActive}
            badge={wishlistCount}
          >
            <Heart size={16} strokeWidth={1.7} />
          </CircleIconBtn>

          <CircleIconBtn
            label={alertsReached ? `Price alerts: ${alertsReached} at your target` : `Price alerts (${alertCount})`}
            to={routePath('alerts')}
            active={page === 'alerts'}
            badge={alertsReached || alertCount}
            badgeTone={alertsReached ? 'success' : 'ink'}
          >
            <Bell size={16} strokeWidth={1.7} />
          </CircleIconBtn>

          {/* Profile / Account pill matching reference image */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className={cx(
                'flex h-10 items-center gap-2.5 rounded-full border pl-1.5 pr-3 text-sm transition',
                profileOpen || page === 'account' || page === 'login'
                  ? 'border-ink/40 bg-surface-2 text-ink'
                  : 'border-border bg-surface-2/75 text-ink-muted hover:border-ink/30 hover:text-ink',
              )}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-semibold text-brand-ink">
                {initial || <User size={14} strokeWidth={2} />}
              </span>
              <span className="max-w-[120px] truncate font-medium text-ink">{user ? user.name : 'Your FindIt'}</span>
              <ChevronDown size={14} className={cx('text-ink-subtle transition-transform', profileOpen && 'rotate-180')} />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-64 animate-fade-in rounded-xl border border-border bg-surface p-2 shadow-pop"
              >
                {user ? (
                  <div className="mb-1.5 rounded-lg bg-surface-2/75 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-[11px] text-ink-muted">{user.email}</p>
                  </div>
                ) : (
                  <Link
                    to={ROUTES.login}
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="btn-primary mb-1.5 w-full py-2 text-xs"
                  >
                    <LogIn size={14} />
                    Sign in / Create account
                  </Link>
                )}
                <Link
                  to={routePath('account')}
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-ink hover:bg-surface-2"
                >
                  <span className="font-medium">Account & saved data</span>
                  <ArrowUpRight size={14} className="text-ink-subtle" />
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    onShowSaved();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-ink-muted hover:bg-surface-2 hover:text-ink"
                >
                  <span>Saved products</span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink">{wishlistCount}</span>
                </button>
                <Link
                  to={routePath('alerts')}
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-2 hover:text-ink"
                >
                  <span>Price alerts</span>
                  <span
                    className={cx(
                      'rounded-full px-2 py-0.5 text-xs font-medium',
                      alertsReached ? 'bg-success/15 text-success' : 'bg-surface-2 text-ink',
                    )}
                  >
                    {alertsReached ? `${alertsReached} reached` : alertCount}
                  </span>
                </Link>
                {user && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      signOut();
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                )}
                <div className="my-1.5 border-t border-border" />
                <div className="flex items-center justify-between px-3 py-1.5 text-xs text-ink-muted">
                  <span>Theme</span>
                  <ThemeToggle />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMenu(!menu)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2/75 text-ink md:hidden"
          aria-label="Menu"
          aria-expanded={menu}
        >
          {menu ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menu && (
        <div className="animate-fade-in border-t border-border px-4 pb-4 md:hidden">
          <nav className="flex flex-col py-2 text-base" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.label}
                to={n.to}
                onClick={() => {
                  setMenu(false);
                  if (!n.page) onHome();
                }}
                className={cx(
                  'flex items-center justify-between border-b border-border py-3',
                  isActive(n) ? 'font-medium text-ink' : 'text-ink-muted',
                )}
              >
                {n.label}
                {n.page === 'alerts' && alertCount > 0 && (
                  <span className={cx('text-sm', alertsReached ? 'text-success' : 'text-ink')}>
                    {alertsReached ? `${alertsReached} reached` : alertCount}
                  </span>
                )}
              </Link>
            ))}
            <Link
              to={routePath('account')}
              onClick={() => setMenu(false)}
              className={cx('border-b border-border py-3', page === 'account' ? 'font-medium text-ink' : 'text-ink-muted')}
            >
              Your FindIt
            </Link>
            {user ? (
              <button
                onClick={() => {
                  signOut();
                  setMenu(false);
                }}
                className="border-b border-border py-3 text-left text-danger"
              >
                Sign out ({user.name})
              </button>
            ) : (
              <Link
                to={ROUTES.login}
                onClick={() => setMenu(false)}
                className={cx('border-b border-border py-3', page === 'login' ? 'font-medium text-ink' : 'text-ink-muted')}
              >
                Sign in
              </Link>
            )}
            <button
              onClick={() => {
                setMenu(false);
                onShowSaved();
              }}
              className="flex items-center justify-between border-b border-border py-3 text-left text-ink-muted"
            >
              Saved products
              <span className="text-sm text-ink">{wishlistCount}</span>
            </button>
          </nav>
          <div className="flex items-center justify-between pt-2 text-sm text-ink-muted">
            Theme <ThemeToggle full />
          </div>
        </div>
      )}

      {/* Category strip + hover mega menu */}
      <div className="pt-1">
        <CategoryMenu activeCategory={activeCategory} onSearch={submit} onBrowse={(q, preset) => onSearch(q, preset)} />
      </div>

      {/* Live scanning indicator */}
      {loading && (
        <div className="border-t border-border bg-surface-2/70">
          <div className="mx-auto flex max-w-[1240px] items-center gap-3 overflow-x-auto px-4 py-2 no-scrollbar lg:px-6" role="status" aria-live="polite">
            <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-ink">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
              </span>
              Scanning stores… {scanned.length}/{scanList.length}
            </span>
            {scanList.map((s) => {
              const done = scanned.includes(s.id);
              const bad = failed.includes(s.id);
              return (
                <span
                  key={s.id}
                  className={cx(
                    'flex shrink-0 items-center gap-1.5 rounded-md bg-surface px-2 py-1 text-[11px] transition',
                    done ? 'text-ink' : 'text-ink-subtle opacity-60',
                  )}
                >
                  <StoreBadge id={s.id} size="xs" />
                  {s.name}
                  {bad ? (
                    <span className="text-[10px] text-warning">unavailable</span>
                  ) : done ? (
                    <Check size={12} className="text-success" />
                  ) : (
                    <span className="h-2.5 w-2.5 animate-spin rounded-full border border-ink-subtle border-t-transparent" />
                  )}
                </span>
              );
            })}
          </div>
          <div className="h-0.5 overflow-hidden bg-ink/5">
            <div className="h-full w-1/4 animate-scan bg-ink" />
          </div>
        </div>
      )}
    </header>
  );
}

/** Crisp underline with centered downward notch matching the active tab in the reference image. */
function ActiveTabUnderline() {
  return (
    <span className="pointer-events-none absolute inset-x-0 -bottom-0.5 flex flex-col items-center" aria-hidden="true">
      <svg viewBox="0 0 60 6" className="h-1.5 w-full overflow-visible text-ink" preserveAspectRatio="none">
        <path d="M0 1 H25 L30 5 L35 1 H60" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

interface CircleIconBtnProps {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  to?: string;
  badge?: number;
  badgeTone?: 'ink' | 'success';
  active?: boolean;
}

function CircleIconBtn({ label, children, onClick, to, badge = 0, badgeTone = 'ink', active }: CircleIconBtnProps) {
  const cls = cx(
    'relative flex h-10 w-10 items-center justify-center rounded-full border transition',
    active
      ? 'border-ink/40 bg-surface-2 text-ink'
      : 'border-border bg-surface-2/75 text-ink-muted hover:border-ink/30 hover:text-ink',
  );
  const inner = (
    <>
      {children}
      {badge > 0 && (
        <span
          className={cx(
            'absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none',
            badgeTone === 'success' ? 'bg-success text-white' : 'bg-ink text-bg',
          )}
        >
          {badge}
        </span>
      )}
    </>
  );
  return to ? (
    <Link to={to} className={cls} aria-label={label} title={label} aria-current={active ? 'page' : undefined}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={cls} aria-label={label} title={label} aria-pressed={active}>
      {inner}
    </button>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-semibold text-ink">{text.slice(i, i + q.length)}</strong>
      {text.slice(i + q.length)}
    </>
  );
}

const THEME_META: Record<ThemeMode, { Icon: LucideIcon; label: string }> = {
  light: { Icon: Sun, label: 'Light' },
  dark: { Icon: Moon, label: 'Dark' },
  system: { Icon: Monitor, label: 'System' },
};

function ThemeToggle({ full }: { full?: boolean }) {
  const { mode, setMode } = useTheme();
  return (
    <div className="flex shrink-0 rounded-full border border-border bg-surface-2 p-0.5" role="radiogroup" aria-label="Color theme">
      {(Object.entries(THEME_META) as Array<[ThemeMode, { Icon: LucideIcon; label: string }]>).map(([id, { Icon, label }]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={mode === id}
          onClick={() => setMode(id)}
          title={`${label} theme`}
          className={cx(
            'flex h-7 items-center justify-center gap-1.5 rounded-full transition',
            full ? 'px-2.5 text-xs' : 'w-7',
            mode === id ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]' : 'text-ink-subtle hover:text-ink',
          )}
        >
          <Icon size={13} />
          {full ? label : <span className="sr-only">{label}</span>}
        </button>
      ))}
    </div>
  );
}
