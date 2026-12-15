import type { AuthForm, AuthUser, PriceAlert } from '../types';
import { BASE, LIVE } from './api';

/**
 * FindIt accounts on the backend (/api/auth/*, /api/me/*; see findit-backend AccountController).
 * The server keeps members, sessions, saved products and price alerts in Postgres (Neon).
 * Demo builds (no live data) and servers without a database fall back to a browser-only account.
 */
export const USER_KEY = 'findit:user';
export const TOKEN_KEY = 'findit:token';
export const SAVED_KEY = 'findit:saved';
export const ALERTS_KEY = 'findit:alerts';
export const AUTH_EVT = 'findit:auth-changed';
export const SAVED_EVT = 'findit:saved-changed';
export const ALERTS_EVT = 'findit:alerts-changed';

export class AccountError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null, remember = true): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    /* storage blocked */
  }
}

async function request<T>(method: string, path: string, body?: unknown, token = getToken()): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new AccountError("Couldn't reach FindIt. Check your connection and try again.", 'offline', 0);
  }
  let data: (T & { ok?: boolean; code?: string; message?: string }) | null = null;
  try {
    data = (await res.json()) as T & { ok?: boolean; code?: string; message?: string };
  } catch {
    /* not JSON: proxy error page, server waking up... */
  }
  if (!res.ok || !data?.ok) {
    const waking = res.status === 502 || res.status === 504;
    throw new AccountError(
      data?.message || (waking ? 'FindIt is waking up. Try again in a minute.' : `Request failed (${res.status})`),
      data?.code || (waking ? 'offline' : 'error'),
      res.status,
    );
  }
  return data;
}

interface SignedIn {
  token: string;
  user: AuthUser;
}

/** Signs in or creates the account on the server. Resolves null when the server can't hold accounts (no database). */
export async function serverSignIn(form: AuthForm): Promise<SignedIn | null> {
  if (!LIVE) return null;
  const path = form.mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
  const body =
    form.mode === 'signup'
      ? { name: form.name, email: form.email, password: form.password, remember: form.remember }
      : { email: form.email, password: form.password, remember: form.remember };
  try {
    return await request<SignedIn>('POST', path, body, null);
  } catch (e) {
    if (e instanceof AccountError && e.code === 'no-database') return null;
    throw e;
  }
}

export const fetchMe = () => request<{ user: AuthUser }>('GET', '/api/auth/me').then((r) => r.user);
export const serverSignOut = (token: string) => request('POST', '/api/auth/logout', undefined, token).catch(() => undefined);
export const fetchSaved = () => request<{ ids: string[] }>('GET', '/api/me/saved').then((r) => r.ids);
export const fetchAlerts = () => request<{ alerts: PriceAlert[] }>('GET', '/api/me/alerts').then((r) => r.alerts);

/* Uploads run one at a time per list, newest wins, so quick clicks can't arrive out of order. */
const pending: Record<string, { body: unknown; running: boolean }> = {};
function upload(path: string, body: unknown): void {
  if (!LIVE || !getToken()) return;
  const slot = (pending[path] ??= { body: null, running: false });
  slot.body = body;
  if (slot.running) return;
  slot.running = true;
  void (async () => {
    while (slot.body !== null) {
      const next = slot.body;
      slot.body = null;
      try {
        await request('PUT', path, next);
      } catch {
        /* offline: the next change or sign-in uploads it again */
      }
    }
    slot.running = false;
  })();
}

export const pushSaved = (ids: string[]) => upload('/api/me/saved', { ids });
export const pushAlerts = (alerts: PriceAlert[]) => upload('/api/me/alerts', { alerts });

export function readList<T>(key: string): T[] {
  try {
    return (JSON.parse(localStorage.getItem(key) || '[]') as T[]) || [];
  } catch {
    return [];
  }
}

export function writeList<T>(key: string, list: T[], evt: string): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(evt));
}

/** After sign-in: merges this browser's saved products and alerts with the account's, and stores the result in both places. */
export async function syncAfterSignIn(): Promise<void> {
  const [ids, alerts] = await Promise.all([fetchSaved(), fetchAlerts()]);
  const savedIds = [...new Set([...ids, ...readList<string>(SAVED_KEY)])];
  const byId = new Map<string, PriceAlert>();
  for (const a of [...alerts, ...readList<PriceAlert>(ALERTS_KEY)]) {
    const prev = byId.get(a.id);
    if (!prev || a.createdAt > prev.createdAt) byId.set(a.id, a);
  }
  const merged = [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
  writeList(SAVED_KEY, savedIds, SAVED_EVT);
  writeList(ALERTS_KEY, merged, ALERTS_EVT);
  if (savedIds.length !== ids.length) pushSaved(savedIds);
  if (merged.length !== alerts.length || merged.some((a, i) => a.createdAt !== alerts[i]?.createdAt)) pushAlerts(merged);
}
