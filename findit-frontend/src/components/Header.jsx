import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Clock, X, TrendingUp, Laptop, Smartphone, Headphones, Cpu, Bell, Check, Sun, Moon, Monitor, Heart, User, Menu } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import Logo from './Logo';
import { SUGGESTIONS, CATEGORIES } from '../data/products';
import { STORE_LIST } from '../data/stores';
import { StoreBadge } from './ui';
import CategoryMenu from './CategoryMenu';
import { cx } from '../lib/format';

const CAT_ICONS = { electronics: Cpu, laptops: Laptop, smartphones: Smartphone, audio: Headphones };
const RECENT_KEY = 'findit:recent';

function useRecent() {
  const [recent, setRecent] = useState(() => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; }
  });
  const save = (list) => { setRecent(list); try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch {} };
  return {
    recent,
    add: (q) => save([q, ...recent.filter((r) => r !== q)].slice(0, 5)),
    remove: (q) => save(recent.filter((r) => r !== q)),
    clear: () => save([]),
  };
}

export default function Header({ query, onSearch, onHome, status, scanned, stores: storeIds, failed = [], activeCategory, wishlistCount = 0, alertCount = 0, alertsReached = 0, page = 'home', onShowSaved, savedActive }) {
  const isActive = (n) => (n.page ? page === n.page : page === 'home');
  const scanList = storeIds?.length ? STORE_LIST.filter((s) => storeIds.includes(s.id)) : STORE_LIST;
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const { recent, add, remove, clear } = useRecent();
  const boxRef = useRef(null);

  useEffect(() => setText(query), [query]);
  useEffect(() => {
    const onDoc = (e) => !boxRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const t = text.trim().toLowerCase();
  const suggestions = useMemo(
    () => (t ? SUGGESTIONS.filter((s) => s.includes(t) && s !== t).slice(0, 6) : SUGGESTIONS.slice(0, 4)),
    [t],
  );
  const showRecent = !t && recent.length > 0;
  const options = [...(showRecent ? recent : []), ...suggestions];

  const submit = (q) => {
    const v = q.trim();
    if (!v) return;
    add(v);
    setText(v);
    setOpen(false);
    setHi(-1);
    onSearch(v);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(options.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(-1, h - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); submit(hi >= 0 ? options[hi] : text); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const loading = status === 'loading';
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90">
      <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-4 py-4 lg:gap-8 lg:px-6">
        <a href="#" onClick={(e) => { e.preventDefault(); onHome(); }} className="flex shrink-0 items-center" aria-label="FindIt home">
          <Logo compact />
        </a>

        <div ref={boxRef} className="relative min-w-0 flex-1 lg:max-w-[372px]">
          <form onSubmit={(e) => { e.preventDefault(); submit(hi >= 0 ? options[hi] : text); }} role="search"
            className="flex items-center rounded-md bg-surface-2 pl-4 ring-ink/10 transition focus-within:ring-2">
            <Search size={18} className="shrink-0 text-ink-subtle" />
            <input
              value={text}
              onChange={(e) => { setText(e.target.value); setOpen(true); setHi(-1); }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKey}
              placeholder="Search"
              className="h-14 w-full min-w-0 bg-transparent px-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
              role="combobox" aria-expanded={open} aria-controls="search-listbox" aria-autocomplete="list" aria-label="Search products across stores"
            />
            {text && (
              <button type="button" onClick={() => { setText(''); setOpen(true); }} className="mr-3 p-1 text-ink-subtle hover:text-ink" aria-label="Clear search"><X size={16} /></button>
            )}
          </form>

          {open && options.length > 0 && (
            <ul id="search-listbox" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 animate-fade-in overflow-hidden rounded-lg border border-border bg-surface py-2 shadow-pop">
              {showRecent && (
                <li className="flex items-center justify-between px-4 pb-1 pt-1 text-xs font-medium text-ink-subtle">
                  Recent searches
                  <button onMouseDown={(e) => { e.preventDefault(); clear(); }} className="text-ink hover:underline">Clear</button>
                </li>
              )}
              {options.map((o, i) => {
                const isRecent = showRecent && i < recent.length;
                const first = showRecent && i === recent.length;
                return (
                  <li key={`${isRecent ? 'r' : 's'}-${o}`} role="option" aria-selected={hi === i}>
                    {first && <div className="px-4 pb-1 pt-2 text-xs font-medium text-ink-subtle">Trending</div>}
                    <div
                      onMouseDown={(e) => { e.preventDefault(); submit(o); }}
                      onMouseEnter={() => setHi(i)}
                      className={cx('group flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm', hi === i ? 'bg-surface-2 text-ink' : 'text-ink-muted')}
                    >
                      {isRecent ? <Clock size={15} className="text-ink-subtle" /> : <TrendingUp size={15} className="text-ink-subtle" />}
                      <span className="flex-1"><Highlight text={o} q={t} /></span>
                      {isRecent && (
                        <button onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); remove(o); }} className="text-ink-subtle opacity-0 hover:text-ink group-hover:opacity-100" aria-label={`Remove ${o}`}><X size={14} /></button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <nav className="hidden items-center gap-10 text-base lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.label} href={n.page ? `#/${n.page}` : '#'} onClick={n.page ? undefined : (e) => { e.preventDefault(); onHome(); }}
              aria-current={isActive(n) ? 'page' : undefined}
              className={cx('transition hover:text-ink', isActive(n) ? 'font-medium text-ink' : 'text-ink-muted/70')}>{n.label}</a>
          ))}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <ThemeToggle />
          <IconBtn label={`Saved products (${wishlistCount})`} onClick={onShowSaved} active={savedActive} badge={wishlistCount}><Heart size={22} strokeWidth={1.6} /></IconBtn>
          <IconBtn label={alertsReached ? `Price alerts: ${alertsReached} at your target` : `Price alerts (${alertCount})`} href="#/alerts" active={page === 'alerts'}
            badge={alertsReached || alertCount} badgeTone={alertsReached ? 'success' : 'ink'}><Bell size={22} strokeWidth={1.6} /></IconBtn>
          <IconBtn label="Your FindIt" href="#/account" active={page === 'account'}><User size={22} strokeWidth={1.6} /></IconBtn>
        </div>
        <button onClick={() => setMenu(!menu)} className="ml-auto p-1 text-ink md:hidden" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={24} /> : <Menu size={24} />}</button>
      </div>

      {menu && (
        <div className="animate-fade-in border-t border-border px-4 pb-4 md:hidden">
          <nav className="flex flex-col py-2 text-base" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.label} href={n.page ? `#/${n.page}` : '#'} onClick={(e) => { setMenu(false); if (!n.page) { e.preventDefault(); onHome(); } }}
                className={cx('flex items-center justify-between border-b border-border py-3', isActive(n) ? 'font-medium text-ink' : 'text-ink-muted')}>
                {n.label}{n.page === 'alerts' && alertCount > 0 && <span className={cx('text-sm', alertsReached ? 'text-success' : 'text-ink')}>{alertsReached ? `${alertsReached} reached` : alertCount}</span>}
              </a>
            ))}
            <a href="#/account" onClick={() => setMenu(false)} className={cx('border-b border-border py-3', page === 'account' ? 'font-medium text-ink' : 'text-ink-muted')}>Your FindIt</a>
            <button onClick={() => { setMenu(false); onShowSaved(); }} className="flex items-center justify-between border-b border-border py-3 text-left text-ink-muted">Saved products<span className="text-sm text-ink">{wishlistCount}</span></button>
          </nav>
          <div className="flex items-center justify-between pt-2 text-sm text-ink-muted">Theme <ThemeToggle full /></div>
        </div>
      )}

      {/* category strip + hover mega menu */}
      <CategoryMenu activeCategory={activeCategory} onSearch={submit} onBrowse={(q, preset) => onSearch(q, preset)} />

      {/* live scanning indicator */}
      {loading && (
        <div className="border-t border-border bg-surface-2/70">
          <div className="mx-auto flex max-w-[1240px] items-center gap-3 overflow-x-auto px-4 py-2 no-scrollbar lg:px-6" role="status" aria-live="polite">
            <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-ink">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink opacity-50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-ink" /></span>
              Scanning stores… {scanned.length}/{scanList.length}
            </span>
            {scanList.map((s) => {
              const done = scanned.includes(s.id);
              const bad = failed.includes(s.id);
              return (
                <span key={s.id} className={cx('flex shrink-0 items-center gap-1.5 rounded-md bg-surface px-2 py-1 text-[11px] transition', done ? 'text-ink' : 'text-ink-subtle opacity-60')}>
                  <StoreBadge id={s.id} size="xs" />{s.name}
                  {bad ? <span className="text-[10px] text-warning">unavailable</span> : done ? <Check size={12} className="text-success" /> : <span className="h-2.5 w-2.5 animate-spin rounded-full border border-ink-subtle border-t-transparent" />}
                </span>
              );
            })}
          </div>
          <div className="h-0.5 overflow-hidden bg-ink/5"><div className="h-full w-1/4 animate-scan bg-ink" /></div>
        </div>
      )}
    </header>
  );
}

const NAV = [{ label: 'Home' }, { label: 'Deals', page: 'deals' }, { label: 'Price alerts', page: 'alerts' }, { label: 'About', page: 'about' }];

function IconBtn({ label, children, onClick, href, badge, badgeTone = 'ink', active }) {
  const cls = cx('relative text-ink transition hover:opacity-70', active && 'after:absolute after:-bottom-2 after:left-1/2 after:h-0.5 after:w-4 after:-translate-x-1/2 after:rounded-full after:bg-ink');
  const inner = (
    <>
      {children}
      {badge > 0 && <span className={cx('absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold', badgeTone === 'success' ? 'bg-success text-white' : 'bg-ink text-bg')}>{badge}</span>}
    </>
  );
  return href
    ? <a href={href} className={cls} aria-label={label} title={label} aria-current={active ? 'page' : undefined}>{inner}</a>
    : <button onClick={onClick} className={cls} aria-label={label} title={label} aria-pressed={active}>{inner}</button>;
}

function Highlight({ text, q }) {
  if (!q) return text;
  const i = text.indexOf(q);
  if (i < 0) return text;
  return <>{text.slice(0, i)}<strong className="font-semibold text-ink">{text.slice(i, i + q.length)}</strong>{text.slice(i + q.length)}</>;
}

const THEME_META = {
  light: { Icon: Sun, label: 'Light' },
  dark: { Icon: Moon, label: 'Dark' },
  system: { Icon: Monitor, label: 'System' },
};

function ThemeToggle({ full }) {
  const { mode, setMode } = useTheme();
  return (
    <div className="flex shrink-0 rounded-md bg-surface-2 p-0.5" role="radiogroup" aria-label="Color theme">
      {Object.entries(THEME_META).map(([id, { Icon, label }]) => (
        <button key={id} role="radio" aria-checked={mode === id} onClick={() => setMode(id)} title={`${label} theme`}
          className={cx('flex h-8 items-center justify-center gap-1.5 rounded-[6px] transition', full ? 'px-2.5 text-xs' : 'w-8',
            mode === id ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]' : 'text-ink-subtle hover:text-ink')}>
          <Icon size={15} />{full ? label : <span className="sr-only">{label}</span>}
        </button>
      ))}
    </div>
  );
}
