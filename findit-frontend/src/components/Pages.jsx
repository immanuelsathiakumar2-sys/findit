import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, BellRing, BellOff, Trash2, Heart, Clock, Search, ShieldCheck, Sparkles, Store, LineChart, Tag, ArrowUpRight, PackageSearch, CheckCircle2, RefreshCw } from 'lucide-react';
import ProductCard, { SkeletonCard } from './ProductCard';
import { ProductImage, StoreBadge } from './ui';
import { STORES, STORE_LIST } from '../data/stores';
import { CATEGORIES } from '../data/products';
import { useAlerts, watchedPrice, isReached } from '../hooks/useAlerts';
import { money, cx, timeAgo } from '../lib/format';
import { href } from '../lib/route';
import { AFFILIATE, AFFILIATE_ON } from '../config';

/** Shared page frame: breadcrumb, title, intro. */
function Page({ crumb, title, intro, children, narrow, actions }) {
  useEffect(() => { window.scrollTo({ top: 0 }); }, [title]);
  return (
    <main className={cx('mx-auto w-full flex-1 px-4 pb-20 lg:px-6', narrow ? 'max-w-[820px]' : 'max-w-[1240px]')}>
      <nav className="flex items-center gap-2 py-6 text-sm text-ink-subtle sm:py-8" aria-label="Breadcrumb">
        <a href="#" className="hover:text-ink">Home</a><ChevronRight size={14} /><span className="text-ink">{crumb}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-[40px]">{title}</h1>
          {intro && <p className="mt-2 max-w-2xl text-base text-ink-muted">{intro}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-8">{children}</div>
    </main>
  );
}

function Empty({ icon: Icon, title, body, children }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-surface-2 px-6 py-16 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-surface text-ink"><Icon size={34} strokeWidth={1.5} /></span>
      <h2 className="mt-5 text-xl font-medium text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{body}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Deals */

export function DealsPage({ deals: feed, now, cardProps }) {
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState('pct');
  const all = feed.items;
  const deals = useMemo(() => {
    const list = all.filter((p) => cat === 'all' || p.category === cat);
    const by = { pct: (a, b) => b.discountPct - a.discountPct, save: (a, b) => (b.mrp - b.bestPrice) - (a.mrp - a.bestPrice), drop: (a, b) => b.tags.includes('price-drop') - a.tags.includes('price-drop') || b.discountPct - a.discountPct };
    return [...list].sort(by[sort]);
  }, [all, cat, sort]);
  const tabs = [{ id: 'all', label: 'All deals' }, ...CATEGORIES.filter((c) => c.id !== 'electronics')];

  return (
    <Page crumb="Deals" title="Today's deals" intro={`Every electronics deal below MRP across the stores we compare${feed.updatedAt ? `, updated ${timeAgo(feed.updatedAt, now)}` : ''}.${feed.source === 'demo' ? ' Demo prices.' : ''}`}
      actions={<button onClick={feed.refresh} disabled={feed.status !== 'done'} className="btn-outline"><RefreshCw size={15} className={cx(feed.status === 'refreshing' && 'animate-spin')} />Refresh</button>}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label="Deal category">
          {tabs.map((t) => {
            const n = t.id === 'all' ? all.length : all.filter((p) => p.category === t.id).length;
            return (
              <button key={t.id} role="tab" aria-selected={cat === t.id} onClick={() => setCat(t.id)}
                className={cx('shrink-0 rounded-md px-4 py-2 text-sm transition', cat === t.id ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-ink-muted hover:text-ink')}>
                {t.label} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-muted">Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto py-2">
            <option value="pct">Biggest % off</option>
            <option value="save">Biggest saving (₹)</option>
            <option value="drop">Recent price drops</option>
          </select>
        </label>
      </div>
      <div className="mt-6">
        {feed.status === 'loading' ? (
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} view="grid" />)}</div>
        ) : deals.length ? (
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {deals.map((p) => <ProductCard key={p.id} p={p} view="grid" {...cardProps(p)} />)}
          </div>
        ) : (
          <Empty icon={Tag} title="No deals here right now" body="Nothing in this category is selling below MRP at the moment. Check back soon." />
        )}
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ Price alerts */

export function AlertsPage({ catalog, onOpen, onHistory }) {
  const { alerts, remove, clear } = useAlerts();
  const rows = alerts.map((a) => {
    const p = catalog.get(a.id);
    return { a, p, now: watchedPrice(a, p), reached: isReached(a, p) };
  }).sort((x, y) => y.reached - x.reached || y.a.createdAt - x.a.createdAt);
  const reached = rows.filter((r) => r.reached).length;

  return (
    <Page crumb="Price alerts" title="Price alerts"
      intro={alerts.length ? `${alerts.length} alert${alerts.length > 1 ? 's' : ''}${reached ? `, ${reached} at your target price` : ''}. Prices are checked every time you visit.` : 'Pick a target price and FindIt flags the product when any store drops to it.'}
      actions={alerts.length > 1 && <button onClick={clear} className="btn-ghost text-sm"><Trash2 size={15} />Remove all</button>}>
      {rows.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {rows.map(({ a, p, now, reached: hit }) => (
            <li key={a.id} className={cx('flex flex-col gap-4 p-4 sm:flex-row sm:items-center', hit && 'bg-success/5')}>
              <button onClick={() => p && onOpen(p)} disabled={!p} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                <span className="h-16 w-20 shrink-0 overflow-hidden rounded-md bg-surface-2">{p && <ProductImage product={p} pad="p-1.5" className="h-full w-full" />}</span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-medium text-ink hover:underline">{a.title}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-subtle">
                    {a.anyStore ? 'Any store' : <><StoreBadge id={a.store} size="xs" />{STORES[a.store]?.name} only</>} · set {new Date(a.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                  </span>
                </span>
              </button>
              <div className="flex items-center gap-6 sm:gap-8">
                <div className="text-right">
                  <p className="text-[11px] text-ink-subtle">Target</p>
                  <p className="text-sm font-semibold tabular-nums text-ink">{money(a.target)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-ink-subtle">Now</p>
                  <p className={cx('text-sm font-semibold tabular-nums', hit ? 'text-success' : 'text-ink')}>{now != null ? money(now) : '—'}</p>
                </div>
                <span className={cx('hidden w-32 items-center gap-1.5 text-xs font-medium sm:flex', hit ? 'text-success' : 'text-ink-muted')}>
                  {hit ? <><CheckCircle2 size={15} />Target reached</> : p ? <><BellRing size={15} />{money(now - a.target)} to go</> : 'Not in current results'}
                </span>
                <div className="ml-auto flex gap-1">
                  {p && <button onClick={() => onHistory(p)} className="btn-ghost h-9 px-2.5 text-xs">Edit</button>}
                  {hit && p && <a href={p.offers.find((o) => o.price === now)?.url || p.offers[0].url} target="_blank" rel="noopener noreferrer sponsored" className="btn-primary h-9 px-3 py-0 text-xs">Buy<ArrowUpRight size={14} /></a>}
                  <button onClick={() => remove(a.id)} className="btn-ghost h-9 w-9 p-0" aria-label={`Remove alert for ${a.title}`}><Trash2 size={16} /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={BellOff} title="No price alerts yet" body="Open any product's price history (the chart icon) and set the price you'd be happy to pay.">
          <a href="#" className="btn-primary">Browse products</a>
          <a href={href('deals')} className="btn-outline px-4">See today's deals</a>
        </Empty>
      )}
      <p className="mt-4 text-xs text-ink-subtle">Alerts are saved in this browser. They show here and on the bell icon when a price reaches your target.</p>
    </Page>
  );
}

/* ------------------------------------------------------------------ Account (this device) */

const RECENT_KEY = 'findit:recent';

export function AccountPage({ saved, catalog, onShowSaved, onSearch }) {
  const { alerts, clear: clearAlerts } = useAlerts();
  const [recent, setRecent] = useState(() => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; } });
  const [wiped, setWiped] = useState(false);
  const savedItems = saved.map((id) => catalog.get(id)).filter(Boolean);

  const wipe = () => {
    try { ['findit:saved', 'findit:alerts', 'findit:recent', 'findit:seen'].forEach((k) => localStorage.removeItem(k)); } catch {}
    clearAlerts();
    setRecent([]);
    setWiped(true);
    setTimeout(() => location.reload(), 900);
  };

  return (
    <Page crumb="Your FindIt" title="Your FindIt" intro="Everything you've saved lives in this browser. No sign-up needed.">
      <div className="grid gap-4 md:grid-cols-3">
        <Tile icon={Heart} title="Saved products" value={savedItems.length} action={<button onClick={onShowSaved} className="btn-outline px-4">View saved</button>}>
          <div className="flex -space-x-2">{savedItems.slice(0, 5).map((p) => <span key={p.id} className="h-10 w-10 overflow-hidden rounded-full bg-surface ring-2 ring-surface-2"><ProductImage product={p} className="h-full w-full" /></span>)}</div>
        </Tile>
        <Tile icon={BellRing} title="Price alerts" value={alerts.length} action={<a href={href('alerts')} className="btn-outline px-4">Manage alerts</a>} />
        <Tile icon={Clock} title="Recent searches" value={recent.length}
          action={recent.length > 0 && <button onClick={() => { try { localStorage.removeItem(RECENT_KEY); } catch {} setRecent([]); }} className="btn-ghost text-sm">Clear history</button>}>
          <div className="flex flex-wrap gap-1.5">{recent.map((r) => <button key={r} onClick={() => onSearch(r)} className="chip">{r}</button>)}</div>
        </Tile>
      </div>

      <section className="mt-10 rounded-lg border border-border p-5">
        <h2 className="text-lg font-semibold text-ink">Your data</h2>
        <p className="mt-1 text-sm text-ink-muted">FindIt keeps your saved products, alerts, recent searches and theme only in this browser. Clearing it can't be undone.</p>
        <button onClick={wipe} disabled={wiped} className="btn mt-4 rounded-md border border-danger/40 px-4 py-2.5 text-sm text-danger hover:bg-danger/5">
          {wiped ? 'Cleared' : 'Clear all FindIt data on this device'}
        </button>
      </section>
    </Page>
  );
}

function Tile({ icon: Icon, title, value, action, children }) {
  return (
    <div className="flex flex-col gap-4 rounded-lg bg-surface-2 p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-md bg-surface"><Icon size={20} strokeWidth={1.6} className="text-ink" /></span>
        <div><p className="text-sm text-ink-muted">{title}</p><p className="text-2xl font-semibold tabular-nums text-ink">{value}</p></div>
      </div>
      {children}
      {action && <div className="mt-auto">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Info pages */

const UPDATED = '14 December 2026';

function Prose({ children }) {
  return <div className="space-y-4 text-[15px] leading-relaxed text-ink-muted [&_a]:text-ink [&_a]:underline [&_b]:text-ink [&_h2]:pt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">{children}</div>;
}

export function AboutPage() {
  const steps = [
    [Search, 'You search once', 'Type what you want, or browse a category with filters.'],
    [Store, 'We check every store', `FindIt asks ${STORE_LIST.map((s) => s.name).join(', ')} at the same time.`],
    [Sparkles, 'We sum it up', 'Same products are matched across stores and reviews are summarised into a short verdict.'],
    [LineChart, 'You buy at the right price', 'See the lowest price, its history, and set an alert for the price you want.'],
  ];
  return (
    <Page crumb="About" title="One search. Every store." intro="FindIt compares prices and reviews across India's biggest online stores, so you don't need ten tabs open to find the best deal.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([Icon, t, b], i) => (
          <div key={t} className="rounded-lg bg-surface-2 p-5">
            <div className="flex items-center justify-between"><Icon size={24} strokeWidth={1.5} className="text-ink" /><span className="text-sm font-semibold text-ink-subtle">0{i + 1}</span></div>
            <h2 className="mt-6 text-base font-semibold text-ink">{t}</h2>
            <p className="mt-1 text-sm text-ink-muted">{b}</p>
          </div>
        ))}
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_360px]">
        <Prose>
          <h2 className="!pt-0">Why FindIt</h2>
          <p>The same laptop can cost thousands of rupees more on one store than another, and prices move every week. Reading hundreds of reviews to find out if a product is any good takes even longer. FindIt does both jobs for you in one search.</p>
          <p>We're independent: no store pays to rank higher. Results are ordered by how well they match your search, and you can sort by price, rating or number of reviews.</p>
          {AFFILIATE_ON && <>
            <h2>How we make money</h2>
            <p>When you buy through a link on FindIt, the store may pay us a small commission. You pay the same price. Read the <a href={href('disclosure')}>affiliate disclosure</a>.</p>
          </>}
        </Prose>
        <div className="space-y-3">
          <a href={href('how-it-works', 'prices')} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:border-ink"><LineChart size={20} className="text-ink" /><span className="flex-1 text-sm font-medium text-ink">How prices are tracked</span><ChevronRight size={16} /></a>
          <a href={href('how-it-works', 'verdicts')} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:border-ink"><Sparkles size={20} className="text-ink" /><span className="flex-1 text-sm font-medium text-ink">How AI verdicts work</span><ChevronRight size={16} /></a>
          <a href={href('privacy')} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:border-ink"><ShieldCheck size={20} className="text-ink" /><span className="flex-1 text-sm font-medium text-ink">Privacy policy</span><ChevronRight size={16} /></a>
        </div>
      </div>
    </Page>
  );
}

export function HowItWorksPage({ anchor }) {
  useEffect(() => { if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }), 50); }, [anchor]);
  return (
    <Page narrow crumb="How it works" title="How FindIt works" intro="Where our prices come from, how verdicts are made, and how alerts work.">
      <Prose>
        <h2 id="prices" className="!pt-0 scroll-mt-40">How prices are tracked</h2>
        <p>Every search asks each store for its current price through the store's official partner programme. Results appear as each store answers; the "Scanning stores" bar shows which ones are done.</p>
        <ul>
          <li><b>Matching:</b> the same model sold by several stores is grouped into one product, so you see every store's price side by side. We match on brand, model name and memory/storage size.</li>
          <li><b>Lowest price:</b> the cheapest in-stock offer is shown first. Filter by store to compare only the shops you use.</li>
          <li><b>Freshness:</b> prices are checked when you search and kept for up to an hour. Press the refresh icon next to "Updated" to check again. The store's checkout price is final.</li>
          <li><b>MRP and discount:</b> the "% off" is against the MRP the store reports.</li>
          <li><b>Price history:</b> we record the lowest price each day. New products start with no history.</li>
        </ul>
        <h2 id="verdicts" className="scroll-mt-40">How AI verdicts work</h2>
        <p>The short verdict on each product ("96% positive, praised for battery life") is written by AI from customer reviews across stores. It looks for what reviewers mention most often and turns that into a one-line summary with the main pros and cons.</p>
        <ul>
          <li>Ratings from different stores are combined into one score, weighted by how many reviews each store has.</li>
          <li>"Verified reviews only" keeps products whose reviews come from verified buyers.</li>
          <li>A verdict is a summary, not a recommendation. Read a few full reviews on the store before you buy.</li>
          <li>Where a store doesn't share reviews with us, we don't show a verdict and link to the store's own reviews instead.</li>
        </ul>
        <h2 id="alerts" className="scroll-mt-40">Price alerts</h2>
        <p>Open a product's price history, pick a target price, and FindIt flags the product under <a href={href('alerts')}>Price alerts</a> and on the bell icon once any store (or the store you chose) reaches it. Alerts are saved in your browser.</p>
      </Prose>
    </Page>
  );
}

export function DisclosurePage() {
  return (
    <Page narrow crumb="Affiliate disclosure" title="Affiliate disclosure" intro={`Last updated ${UPDATED}`}>
      <Prose>
        {AFFILIATE_ON ? <>
          <p>FindIt is free to use. Some links to stores (buttons like "Buy on Amazon" or "Visit") are affiliate links. If you buy something after clicking one, the store may pay FindIt a commission. <b>You pay the same price</b> whether or not you use our link.</p>
          <p>Commissions never decide which products we show or the order they appear in. Results are ranked by how well they match your search, and prices are shown exactly as the stores report them.</p>
          {AFFILIATE.amazon && <p>As an Amazon Associate, FindIt earns from qualifying purchases.</p>}
          {AFFILIATE.flipkart && <p>FindIt is a participant in the Flipkart Affiliate Programme.</p>}
        </> : <>
          <p>FindIt is free to use. Right now FindIt doesn't earn any commission from stores: the links to stores are ordinary links.</p>
          <p>If that changes, this page will say which stores pay FindIt a commission. Commissions will never decide which products we show or the order they appear in, and you'll always pay the same price.</p>
        </>}
        <p>Store names and logos are trademarks of their owners and are used only to show where each price comes from. FindIt is not owned by or affiliated with any store.</p>
      </Prose>
    </Page>
  );
}

export function PrivacyPage() {
  return (
    <Page narrow crumb="Privacy policy" title="Privacy policy" intro={`Last updated ${UPDATED}`}>
      <Prose>
        <p>FindIt is built to need as little of your data as possible. You don't need an account to use it.</p>
        <h2>What's stored in your browser</h2>
        <p>These stay on your device (in your browser's local storage) and are never sent to us:</p>
        <ul>
          <li>Products you save (the heart icon) and your price alerts</li>
          <li>Your last five searches, to show them in the search box</li>
          <li>Recently viewed product details, for up to 24 hours</li>
          <li>Your light/dark theme choice</li>
        </ul>
        <p>You can delete all of it at any time from <a href={href('account')}>Your FindIt</a>, or by clearing your browser data.</p>
        <h2>What our server sees</h2>
        <p>When you search, your search words are sent to our server and on to the stores' official partner APIs to get prices. We don't attach your name, email or any account to a search, and we keep search results for up to an hour to stay fast. Our hosting provider may keep standard server logs (such as IP address and time) for security.</p>
        <h2>When you visit a store</h2>
        <p>{AFFILIATE_ON ? 'Store links carry our affiliate tag so the store knows you came from FindIt. ' : ''}Once you're on the store's site, its own privacy policy applies.</p>
        <h2>Cookies</h2>
        <p>FindIt doesn't set advertising or tracking cookies.</p>
        <h2>Contact</h2>
        <p>Questions about privacy? Email <a href="mailto:immanuelsathiakumar2@gmail.com">immanuelsathiakumar2@gmail.com</a> and we'll reply within 30 days.</p>
      </Prose>
    </Page>
  );
}

/* ------------------------------------------------------------------ Missing product */

export function ProductNotFound() {
  return (
    <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-16 lg:px-6">
      <Empty icon={PackageSearch} title="We couldn't find that product" body="It may have left the stores' listings, or the link is from an old search. Try searching for it again.">
        <a href="#" className="btn-primary">Back to search</a>
        <a href={href('deals')} className="btn-outline px-4">See today's deals</a>
      </Empty>
    </main>
  );
}
