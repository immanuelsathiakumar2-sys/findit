import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Heart, Clock, LogIn, LogOut, User, type LucideIcon } from 'lucide-react';
import { Page } from './PageShell';
import { ProductImage } from '../components/ui';
import { useAlerts } from '../hooks/useAlerts';
import { useAuth } from '../hooks/useAuth';
import { ROUTES, routePath } from '../lib/route';
import type { Product } from '../types';

const RECENT_KEY = 'findit:recent';

interface AccountPageProps {
  saved: string[];
  catalog: Map<string, Product>;
  onShowSaved: () => void;
  onSearch: (query: string) => void;
}

export default function AccountPage({ saved, catalog, onShowSaved, onSearch }: AccountPageProps) {
  const { alerts, clear: clearAlerts } = useAlerts();
  const { user, signOut } = useAuth();
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return (JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as string[]) || [];
    } catch {
      return [];
    }
  });
  const [wiped, setWiped] = useState(false);
  const savedItems = saved.map((id) => catalog.get(id)).filter((p): p is Product => Boolean(p));

  const wipe = () => {
    signOut(); // first, so nothing below is sent to the account on the server
    try {
      ['findit:saved', 'findit:recent', 'findit:seen'].forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    clearAlerts();
    setRecent([]);
    setWiped(true);
    setTimeout(() => location.reload(), 900);
  };

  return (
    <Page crumb="Your FindIt" title="Your FindIt" intro={user && !user.local ? 'Your saved products and alerts follow your account on every device.' : "Everything you've saved lives in this browser. Sign in to personalize your workspace."}>
      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-base font-semibold text-brand-ink">
            {user ? user.name.charAt(0).toUpperCase() : <User size={20} />}
          </span>
          <div>
            <p className="text-base font-semibold text-ink">{user ? user.name : 'Guest session'}</p>
            <p className="text-xs text-ink-muted">
              {user ? user.email : 'Sign in to personalize your profile on this device.'}
            </p>
          </div>
        </div>
        {user ? (
          <button onClick={signOut} className="btn-outline px-4 text-xs">
            <LogOut size={14} />
            Sign out
          </button>
        ) : (
          <Link to={ROUTES.login} className="btn-primary px-5 text-xs">
            <LogIn size={14} />
            Sign in
          </Link>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <Tile
          icon={Heart}
          title="Saved products"
          value={savedItems.length}
          action={
            <button onClick={onShowSaved} className="btn-outline px-4">
              View saved
            </button>
          }
        >
          <div className="flex -space-x-2">
            {savedItems.slice(0, 5).map((p) => (
              <span key={p.id} className="h-10 w-10 overflow-hidden rounded-full bg-surface ring-2 ring-surface-2">
                <ProductImage product={p} className="h-full w-full" />
              </span>
            ))}
          </div>
        </Tile>
        <Tile
          icon={BellRing}
          title="Price alerts"
          value={alerts.length}
          action={
            <Link to={routePath('alerts')} className="btn-outline px-4">
              Manage alerts
            </Link>
          }
        />
        <Tile
          icon={Clock}
          title="Recent searches"
          value={recent.length}
          action={
            recent.length > 0 && (
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem(RECENT_KEY);
                  } catch {
                    /* ignore */
                  }
                  setRecent([]);
                }}
                className="btn-ghost text-sm"
              >
                Clear history
              </button>
            )
          }
        >
          <div className="flex flex-wrap gap-1.5">
            {recent.map((r) => (
              <button key={r} onClick={() => onSearch(r)} className="chip">
                {r}
              </button>
            ))}
          </div>
        </Tile>
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">Your data</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {user && !user.local
            ? 'Your saved products and alerts are kept in your FindIt account. This clears this browser (recent searches, theme and the copies here) and signs you out; your account keeps its lists.'
            : "FindIt keeps your saved products, alerts, recent searches and theme only in this browser. Clearing it can't be undone."}
        </p>
        <button
          onClick={wipe}
          disabled={wiped}
          className="btn mt-4 rounded-full border border-danger/40 px-5 py-2.5 text-sm text-danger hover:bg-danger/10"
        >
          {wiped ? 'Cleared' : 'Clear all FindIt data on this device'}
        </button>
      </section>
    </Page>
  );
}

interface TileProps {
  icon: LucideIcon;
  title: string;
  value: number;
  action?: ReactNode;
  children?: ReactNode;
}

function Tile({ icon: Icon, title, value, action, children }: TileProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-2">
          <Icon size={20} strokeWidth={1.6} className="text-ink" />
        </span>
        <div>
          <p className="text-xs text-ink-muted">{title}</p>
          <p className="text-2xl font-light tracking-tight tabular-nums text-ink">{value}</p>
        </div>
      </div>
      {children}
      {action && <div className="mt-auto">{action}</div>}
    </div>
  );
}
